(function(){
'use strict';
if(window.THAVehicleHistoryV1)return;
const DB_NAME='tha_vehicle_history_v1',DB_VERSION=1;
const STORE_NAMES=['vehicles','services','mileage','documents','reminders','photos'];
let dbPromise=null,renderSequence=0,objectUrls=[];
const state={page:'list',vehicleId:null,tab:'overview',editingId:null};
const $=id=>document.getElementById(id);
const uid=()=> 'vh_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,9);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function openDB(){
 if(dbPromise)return dbPromise;
 dbPromise=new Promise((resolve,reject)=>{
  if(!window.indexedDB){reject(new Error('This browser does not support IndexedDB. Vehicle History cannot save records.'));return;}
  const request=indexedDB.open(DB_NAME,DB_VERSION);
  request.onupgradeneeded=event=>{
   const db=event.target.result;
   if(!db.objectStoreNames.contains('vehicles')){const s=db.createObjectStore('vehicles',{keyPath:'id'});s.createIndex('registration','registration',{unique:false});s.createIndex('updatedAt','updatedAt',{unique:false});}
   for(const name of STORE_NAMES.slice(1)){
    if(!db.objectStoreNames.contains(name)){const s=db.createObjectStore(name,{keyPath:'id'});s.createIndex('vehicleId','vehicleId',{unique:false});s.createIndex('date','date',{unique:false});}
   }
  };
  request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>db.close();resolve(db);};
  request.onerror=()=>reject(request.error||new Error('Vehicle History database could not be opened.'));
  request.onblocked=()=>reject(new Error('Vehicle History database upgrade is blocked by another open tab. Close other app tabs and try again.'));
 });
 return dbPromise;
}
function requestValue(req){return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||new Error('IndexedDB request failed.'));});}
async function getAll(store,vehicleId){
 const db=await openDB(),tx=db.transaction(store,'readonly'),os=tx.objectStore(store);
 return requestValue(vehicleId&&store!=='vehicles'?os.index('vehicleId').getAll(vehicleId):os.getAll());
}
async function getOne(store,id){const db=await openDB(),tx=db.transaction(store,'readonly');return requestValue(tx.objectStore(store).get(id));}
async function putOne(store,value){
 const db=await openDB();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(store,'readwrite');tx.objectStore(store).put(value);
  tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error||new Error('Could not save '+store+'.'));tx.onabort=()=>reject(tx.error||new Error('Save was cancelled.'));
 });
}
async function saveMileageRecord(vehicleId,miles,date,source,notes){
 const numeric=Number(miles);if(!Number.isFinite(numeric)||numeric<0)throw new Error('Enter a valid mileage reading.');
 const db=await openDB();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(['mileage','vehicles'],'readwrite'),m=tx.objectStore('mileage'),v=tx.objectStore('vehicles');
  const record={id:uid(),vehicleId,miles:numeric,date:date||today(),source:source||'manual',notes:notes||'',createdAt:new Date().toISOString()};
  m.put(record);
  const req=v.get(vehicleId);
  req.onsuccess=()=>{const vehicle=req.result;if(vehicle&&numeric>=Number(vehicle.currentMileage||0)){vehicle.currentMileage=numeric;vehicle.updatedAt=new Date().toISOString();v.put(vehicle);}};
  tx.oncomplete=()=>resolve(record);tx.onerror=()=>reject(tx.error||new Error('Mileage could not be saved.'));tx.onabort=()=>reject(tx.error||new Error('Mileage save was cancelled.'));
 });
}
async function saveVehicle(data){
 const now=new Date().toISOString(),id=data.id||uid();
 const old=data.id?await getOne('vehicles',data.id):null;
 const vehicle={...(old||{}),...data,id,createdAt:old?.createdAt||now,updatedAt:now,status:'active'};
 await putOne('vehicles',vehicle);return vehicle;
}
async function listVehicles(){const list=await getAll('vehicles');return list.filter(v=>v.status!=='archived').sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));}
async function bundle(vehicleId){
 const vehicle=await getOne('vehicles',vehicleId);if(!vehicle)throw new Error('Vehicle record was not found.');
 const [services,mileage,documents,reminders,photos]=await Promise.all(STORE_NAMES.slice(1).map(s=>getAll(s,vehicleId)));
 const newest=(a,b)=>String(b.date||b.createdAt||'').localeCompare(String(a.date||a.createdAt||''));
 return {vehicle,services:services.sort(newest),mileage:mileage.sort(newest),documents:documents.sort(newest),reminders:reminders.sort((a,b)=>String(a.dueDate||'').localeCompare(String(b.dueDate||''))),photos:photos.sort(newest)};
}
function clearUrls(){objectUrls.forEach(u=>URL.revokeObjectURL(u));objectUrls=[];}
function urlFor(blob){if(!blob)return '';const url=URL.createObjectURL(blob);objectUrls.push(url);return url;}
function fmtDate(value){if(!value)return 'Not set';const d=new Date(value+'T00:00:00');return Number.isNaN(d.getTime())?esc(value):d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});}
function fmtMiles(value){const n=Number(value);return Number.isFinite(n)?n.toLocaleString('en-GB')+' miles':'Not recorded';}
function fileIcon(type){return String(type||'').includes('pdf')?'📄':String(type||'').startsWith('image/')?'🖼️':'📎';}
function helpAttach(){
 const root=$('vehicleHistoryApp');
 if(root&&window.THAHelpRuntime&&typeof window.THAHelpRuntime.attach==='function')window.THAHelpRuntime.attach([root]);
}
function shell(inner){return '<div class="tha-vh">'+inner+'</div>';}
function topbar(back,label){return '<div class="vh-topbar"><button class="vh-back" type="button" onclick="'+back+'" data-help-id="THA-HLP-0149">← '+label+'</button><span class="vh-eyebrow">VEHICLE WORKSPACE</span></div>';}
function pageHeader(title,subtitle){return '<div class="vh-eyebrow">THE HANDYMAN · VEHICLE HISTORY</div><h1 class="vh-title">'+title+'</h1><p class="vh-subtitle">'+subtitle+'</p>';}
async function render(){
 const root=$('vehicleHistoryApp');if(!root)return;
 const seq=++renderSequence;clearUrls();root.hidden=false;
 try{
  if(state.page==='list'){const vehicles=await listVehicles();if(seq!==renderSequence)return;root.innerHTML=shell(topbar('closeVehicleHistory()','Main Menu')+'<div class="vh-hero">'+pageHeader('Vehicle History','Keep every vehicle, service, mileage reading and important document in one organised place — separate from Accountancy.')+'<span class="vh-count">🚘 '+vehicles.length+' '+(vehicles.length===1?'vehicle':'vehicles')+'</span></div><div class="vh-toolbar"><div><h2 style="margin:0;color:#142b4a">My Vehicles</h2><p class="vh-muted" style="margin:3px 0 0">Select a vehicle to view its complete history.</p></div><div class="vh-form-actions" style="margin:0"><button class="vh-secondary" type="button" onclick="vhExportBackup()" data-help-id="THA-HLP-0150">Export Backup</button><label class="vh-secondary" data-help-id="THA-HLP-0150" style="display:inline-flex;align-items:center">Restore Backup<input type="file" accept=".json,application/json" hidden onchange="vhRestoreBackup(this.files[0]);this.value=\'\'"></label><button class="vh-primary" type="button" onclick="vhNewVehicle()" data-help-id="THA-HLP-0141">＋ Add New Vehicle</button></div></div>'+(vehicles.length?'<div class="vh-list">'+vehicles.map(v=>'<article class="vh-card">'+(v.photoBlob?'<img class="vh-card-photo" src="'+urlFor(v.photoBlob)+'" alt="'+esc(v.name)+'">':'<div class="vh-card-photo-placeholder">🚘</div>')+'<div class="vh-card-body"><h3 class="vh-card-title">'+esc(v.name||v.make+' '+v.model)+'</h3><div class="vh-reg">'+esc(v.registration||'NO REGISTRATION')+'</div><div class="vh-mileage">'+fmtMiles(v.currentMileage)+'</div><div class="vh-muted">'+esc([v.year,v.make,v.model].filter(Boolean).join(' · '))+'</div><div class="vh-chip-row"><span class="vh-chip">Service records kept separately</span></div></div><button class="vh-card-open" type="button" onclick="vhOpenVehicle(\''+esc(v.id)+'\')" data-help-id="THA-HLP-0143">Open Vehicle →</button></article>').join('')+'</div>':'<div class="vh-empty"><div class="vh-empty-icon">🚘</div><strong>No vehicles added yet</strong>Add your first vehicle to start keeping its service and document history.<div style="margin-top:16px"><button class="vh-primary" onclick="vhNewVehicle()" data-help-id="THA-HLP-0141">＋ Add Your First Vehicle</button></div></div>')+'<div class="vh-note" style="margin-top:16px">🔒 Vehicle History uses its own local database. It does not create or change Accountancy income, expenses, invoices or customer records.</div>');helpAttach();return;}
  if(state.page==='form'){root.innerHTML=shell(topbar('vhCancelVehicleForm()','Back')+pageHeader(state.editingId?'Edit Vehicle':'Add New Vehicle','Enter the vehicle details. You can add or replace the main photo here.')+vehicleFormMarkup());helpAttach();return;}
  if(state.page==='detail'){const data=await bundle(state.vehicleId);if(seq!==renderSequence)return;root.innerHTML=shell(topbar('vhBackToList()','All Vehicles')+detailHeader(data.vehicle)+tabsMarkup()+renderTab(data));helpAttach();return;}
 }catch(error){if(seq!==renderSequence)return;root.innerHTML=shell(topbar('closeVehicleHistory()','Main Menu')+'<div class="vh-alert"><strong>Vehicle History could not load.</strong><p>'+esc(error.message||error)+'</p><button class="vh-secondary" onclick="renderVehicleHistory()">Try Again</button></div>');}
}
function vehicleFormMarkup(){
 const current=state.formVehicle||{};
 return '<div class="vh-panel"><div class="vh-grid">'+field('Vehicle name *','vhName',current.name,'e.g. Ford Transit Custom')+field('Registration number *','vhReg',current.registration,'e.g. AB12 CDE')+field('Make','vhMake',current.make,'e.g. Ford')+field('Model','vhModel',current.model,'e.g. Transit Custom')+field('Year','vhYear',current.year,'e.g. 2023','number')+field('Current mileage','vhMiles',current.currentMileage,'e.g. 68450','number')+field('VIN / Chassis number','vhVin',current.vin,'Vehicle identification number')+field('Fuel type','vhFuel',current.fuel,'e.g. Diesel, Petrol, Electric')+field('Colour','vhColour',current.colour,'e.g. White')+'<div class="vh-field full"><label for="vhVehiclePhoto">Main vehicle photo</label><input id="vhVehiclePhoto" type="file" accept="image/*"><p class="vh-hint">Choose a clear photo of this vehicle. A new photo replaces the current cover photo.</p>'+(current.photoBlob?'<p class="vh-hint">A vehicle photo is already saved.</p>':'')+'</div></div><div class="vh-form-actions"><button class="vh-primary" onclick="vhSaveVehicle()" data-help-id="THA-HLP-0142">Save Vehicle</button><button class="vh-secondary" onclick="vhCancelVehicleForm()">Cancel</button></div></div>';
}
function field(label,id,value,placeholder,type){
 return '<div class="vh-field"><label for="'+id+'">'+label+'</label><input id="'+id+'" type="'+(type||'text')+'" value="'+esc(value||'')+'" placeholder="'+esc(placeholder||'')+'" '+(type==='number'?'min="0" step="1" inputmode="numeric"':'')+'></div>';
}
function detailHeader(v){
 return '<div class="vh-detail-hero">'+(v.photoBlob?'<img class="vh-detail-photo" src="'+urlFor(v.photoBlob)+'" alt="'+esc(v.name)+'">':'<div class="vh-detail-photo" style="display:grid;place-items:center;font-size:38px">🚘</div>')+'<div><div class="vh-eyebrow">'+esc(v.registration||'VEHICLE')+'</div><h1 class="vh-detail-name">'+esc(v.name)+'</h1><div class="vh-muted">'+esc([v.year,v.make,v.model].filter(Boolean).join(' · '))+'</div><div class="vh-mileage" style="font-size:18px;margin:6px 0 0">'+fmtMiles(v.currentMileage)+'</div><div class="vh-record-actions"><button class="vh-secondary" onclick="vhEditVehicle()" data-help-id="THA-HLP-0142">Edit Details</button></div></div></div>';
}
const TABS=[['overview','Overview'],['services','Service History'],['mileage','Mileage Log'],['documents','Documents'],['reminders','Reminders'],['gallery','Photo Gallery']];
function tabsMarkup(){return '<div class="vh-tabs" role="tablist">'+TABS.map(([id,label])=>'<button class="vh-tab" type="button" role="tab" aria-selected="'+(state.tab===id)+'" onclick="vhSetTab(\''+id+'\')" data-help-id="'+({'overview':'THA-HLP-0143','services':'THA-HLP-0144','mileage':'THA-HLP-0145','documents':'THA-HLP-0146','reminders':'THA-HLP-0147','gallery':'THA-HLP-0148'}[id])+'">'+label+'</button>').join('')+'</div>';}
function reminderState(r,vehicle){if(r.status==='done')return 'Completed';const dateDue=!!r.dueDate&&r.dueDate<=today();const milesDue=Number(r.dueMileage)>0&&Number(vehicle.currentMileage||0)>=Number(r.dueMileage);return dateDue||milesDue?'Due now':'Upcoming';}
function renderTab(d){
 if(state.tab==='overview')return overviewMarkup(d);
 if(state.tab==='services')return servicesMarkup(d);
 if(state.tab==='mileage')return mileageMarkup(d);
 if(state.tab==='documents')return documentsMarkup(d);
 if(state.tab==='reminders')return remindersMarkup(d);
 return galleryMarkup(d);
}
function overviewMarkup(d){
 const v=d.vehicle,latest=d.services[0],next=d.reminders.filter(x=>x.status!=='done').sort((a,b)=>String(a.dueDate||'').localeCompare(String(b.dueDate||'')))[0],insurance=d.documents.filter(x=>x.category==='Insurance Policy').sort((a,b)=>String(b.expiryDate||'').localeCompare(String(a.expiryDate||'')))[0],mot=d.documents.filter(x=>x.category==='MOT Certificate').sort((a,b)=>String(b.expiryDate||'').localeCompare(String(a.expiryDate||'')))[0];
 return '<section class="vh-panel"><div class="vh-section-title"><h3>Vehicle Overview</h3><span class="vh-chip good">Active vehicle</span></div><div class="vh-stats"><div class="vh-stat"><span>Current Mileage</span><strong>'+fmtMiles(v.currentMileage)+'</strong></div><div class="vh-stat"><span>Last Service</span><strong>'+esc(latest?fmtDate(latest.date):'Not recorded')+'</strong></div><div class="vh-stat"><span>Insurance Expiry</span><strong>'+esc(insurance?fmtDate(insurance.expiryDate):'Not recorded')+'</strong></div><div class="vh-stat"><span>MOT Expiry</span><strong>'+esc(mot?fmtDate(mot.expiryDate):'Not recorded')+'</strong></div></div></section><section class="vh-panel"><h3>Vehicle Details</h3><div class="vh-grid">'+[['Registration',v.registration],['Make',v.make],['Model',v.model],['Year',v.year],['VIN / Chassis',v.vin],['Fuel',v.fuel],['Colour',v.colour]].map(x=>'<div><div class="vh-muted">'+x[0]+'</div><strong>'+esc(x[1]||'Not recorded')+'</strong></div>').join('')+'</div></section><section class="vh-panel"><h3>Next Reminder</h3>'+(next?'<div class="vh-record"><strong>'+esc(next.title)+'</strong><div class="vh-record-meta">'+esc(fmtDate(next.dueDate))+(next.dueMileage?' · '+fmtMiles(next.dueMileage):'')+'</div></div>':'<p class="vh-muted">No upcoming reminders have been added.</p>')+'</section><div class="vh-note">Service history, documents and reminders are stored in the separate Vehicle History database. They are not posted to Accountancy.</div>';
}
function addButton(label,fn,id){return '<button class="vh-primary" type="button" onclick="'+fn+'" data-help-id="'+id+'">＋ '+label+'</button>';}
function servicesMarkup(d){
 return '<section class="vh-panel"><div class="vh-section-title"><div><h3>Service History</h3><p class="vh-muted">Repairs, maintenance and service invoices for this vehicle.</p></div>'+addButton('Add Service','vhToggleForm(\'service\')','THA-HLP-0144')+'</div><div id="vhServiceForm" class="vh-hidden">'+serviceFormMarkup()+'</div>'+(d.services.length?d.services.map(s=>'<article class="vh-record"><div class="vh-record-head"><div><h4 class="vh-record-title">'+esc(s.title||'Service / Repair')+'</h4><div class="vh-record-meta">'+esc(fmtDate(s.date))+' · '+fmtMiles(s.mileage)+(s.workshop?' · '+esc(s.workshop):'')+'</div></div><span class="vh-chip">'+esc(s.type||'Service')+'</span></div><p class="vh-record-body">'+esc(s.workDone||'No work details entered.')+'</p>'+(s.notes?'<p class="vh-muted">'+esc(s.notes)+'</p>':'')+(s.invoiceDocumentId?'<div class="vh-record-actions"><button class="vh-secondary" onclick="vhDownloadFile(\'documents\',\''+esc(s.invoiceDocumentId)+'\')">View Invoice / Receipt</button></div>':'')+'</article>').join(''):'<div class="vh-empty"><strong>No service records yet</strong>Add the first repair or maintenance visit.</div>')+'</section>';
}
function serviceFormMarkup(){
 return '<div class="vh-panel" style="background:#f7f9fc"><h3>New Service Record</h3><div class="vh-grid">'+field('Service / repair title *','vhServiceTitle','','e.g. Full service')+'<div class="vh-field"><label for="vhServiceType">Type</label><select id="vhServiceType"><option>Routine Service</option><option>Repair</option><option>Inspection</option><option>Tyres</option><option>Brakes</option><option>Other</option></select></div>'+field('Date *','vhServiceDate',today(),'','date')+field('Mileage *','vhServiceMiles','','Mileage at the time','number')+field('Garage / mechanic','vhServiceWorkshop','','Name of garage')+'<div class="vh-field full"><label for="vhServiceWork">Work carried out *</label><textarea id="vhServiceWork" placeholder="List the work completed, parts replaced and checks carried out"></textarea></div><div class="vh-field full"><label for="vhServiceNotes">Notes</label><textarea id="vhServiceNotes" placeholder="Optional notes"></textarea></div><div class="vh-field full"><label for="vhServiceInvoice">Invoice / receipt (photo or PDF)</label><input id="vhServiceInvoice" type="file" accept="image/*,application/pdf"></div>'+field('Next service date','vhNextServiceDate','','','date')+field('Next service mileage','vhNextServiceMiles','','e.g. 75000','number')+'</div><div class="vh-form-actions"><button class="vh-primary" onclick="vhSaveService()" data-help-id="THA-HLP-0144">Save Service Record</button><button class="vh-secondary" onclick="vhToggleForm(\'service\')">Cancel</button></div></div>';
}
function mileageMarkup(d){
 return '<section class="vh-panel"><div class="vh-section-title"><div><h3>Mileage Log</h3><p class="vh-muted">Keep dated mileage readings. Earlier readings remain in the history.</p></div>'+addButton('Add Mileage','vhToggleForm(\'mileage\')','THA-HLP-0145')+'</div><div id="vhMileageForm" class="vh-hidden"><div class="vh-panel" style="background:#f7f9fc"><div class="vh-grid">'+field('Date *','vhMileageDate',today(),'','date')+field('Mileage *','vhMileageValue','','Odometer reading','number')+'<div class="vh-field full"><label for="vhMileageNotes">Notes</label><textarea id="vhMileageNotes" placeholder="Where was this reading taken?"></textarea></div></div><div class="vh-form-actions"><button class="vh-primary" onclick="vhSaveMileage()" data-help-id="THA-HLP-0145">Save Mileage</button><button class="vh-secondary" onclick="vhToggleForm(\'mileage\')">Cancel</button></div></div></div>'+(d.mileage.length?d.mileage.map(m=>'<article class="vh-record"><div class="vh-record-head"><div><h4 class="vh-record-title">'+fmtMiles(m.miles)+'</h4><div class="vh-record-meta">'+esc(fmtDate(m.date))+' · '+esc(m.source==='service'?'Recorded with service':'Manual entry')+'</div></div></div>'+(m.notes?'<p class="vh-record-body">'+esc(m.notes)+'</p>':'')+'</article>').join(''):'<div class="vh-empty"><strong>No mileage readings yet</strong>Record the odometer reading when you add or check the vehicle.</div>')+'</section>';
}
function documentsMarkup(d){
 return '<section class="vh-panel"><div class="vh-section-title"><div><h3>Documents & Insurance</h3><p class="vh-muted">Store insurance policies, contracts, MOT certificates and invoices.</p></div>'+addButton('Upload Document','vhToggleForm(\'document\')','THA-HLP-0146')+'</div><div id="vhDocumentForm" class="vh-hidden"><div class="vh-panel" style="background:#f7f9fc"><h3>Upload a Document</h3><div class="vh-grid"><div class="vh-field"><label for="vhDocCategory">Document type</label><select id="vhDocCategory"><option>Insurance Policy</option><option>Insurance Contract</option><option>MOT Certificate</option><option>Road Tax</option><option>Purchase Contract</option><option>V5C / Registration</option><option>Warranty</option><option>Service Invoice</option><option>Other</option></select></div>'+field('Document title *','vhDocTitle','','e.g. 2026 insurance policy')+field('Insurance provider','vhDocProvider','','Company name')+field('Policy number','vhDocPolicy','','Policy reference')+field('Start / issue date','vhDocStart',today(),'','date')+field('Expiry / renewal date','vhDocExpiry','','','date')+'<div class="vh-field full"><label for="vhDocFile">File (photo or PDF) *</label><input id="vhDocFile" type="file" accept="image/*,application/pdf"></div><div class="vh-field full"><label for="vhDocNotes">Notes</label><textarea id="vhDocNotes"></textarea></div></div><div class="vh-form-actions"><button class="vh-primary" onclick="vhSaveDocument()" data-help-id="THA-HLP-0146">Save Document</button><button class="vh-secondary" onclick="vhToggleForm(\'document\')">Cancel</button></div></div></div>'+(d.documents.length?d.documents.map(doc=>'<article class="vh-record"><div class="vh-file-row"><div class="vh-file-icon">'+fileIcon(doc.type)+'</div><div class="vh-file-info"><div class="vh-file-name">'+esc(doc.title)+'</div><div class="vh-record-meta">'+esc(doc.category)+' · '+esc(doc.name||'No file name')+'</div><div class="vh-record-meta">'+(doc.expiryDate?'Expires '+esc(fmtDate(doc.expiryDate)):'No expiry date')+(doc.provider?' · '+esc(doc.provider):'')+'</div></div></div>'+(doc.notes?'<p class="vh-record-body">'+esc(doc.notes)+'</p>':'')+'<div class="vh-record-actions"><button class="vh-secondary" onclick="vhDownloadFile(\'documents\',\''+esc(doc.id)+'\')">View / Download</button><label class="vh-secondary" style="display:inline-flex;align-items:center">Replace File<input type="file" accept="image/*,application/pdf" hidden onchange="vhReplaceDocument(\''+esc(doc.id)+'\',this.files[0])"></label></div></article>').join(''):'<div class="vh-empty"><strong>No documents uploaded</strong>Upload an insurance policy, contract, MOT certificate or other vehicle document.</div>')+'</section>';
}
function remindersMarkup(d){
 return '<section class="vh-panel"><div class="vh-section-title"><div><h3>Reminders</h3><p class="vh-muted">Track dates and mileage targets for services, MOT, insurance and renewals.</p></div>'+addButton('Add Reminder','vhToggleForm(\'reminder\')','THA-HLP-0147')+'</div><div id="vhReminderForm" class="vh-hidden"><div class="vh-panel" style="background:#f7f9fc"><div class="vh-grid"><div class="vh-field"><label for="vhReminderType">Reminder type</label><select id="vhReminderType"><option>Next Service</option><option>MOT</option><option>Insurance Renewal</option><option>Road Tax</option><option>Tyres</option><option>Warranty</option><option>Other</option></select></div>'+field('Reminder title *','vhReminderTitle','','e.g. Book annual service')+field('Due date','vhReminderDate','','','date')+field('Due mileage','vhReminderMiles','','e.g. 75000','number')+'<div class="vh-field full"><label for="vhReminderNotes">Notes</label><textarea id="vhReminderNotes"></textarea></div></div><div class="vh-form-actions"><button class="vh-primary" onclick="vhSaveReminder()" data-help-id="THA-HLP-0147">Save Reminder</button><button class="vh-secondary" onclick="vhToggleForm(\'reminder\')">Cancel</button></div></div></div>'+(d.reminders.length?d.reminders.map(r=>'<article class="vh-record"><div class="vh-record-head"><div><h4 class="vh-record-title">'+esc(r.title)+'</h4><div class="vh-record-meta">'+esc(r.type)+' · '+(r.dueDate?esc(fmtDate(r.dueDate)):'No date')+(r.dueMileage?' · '+fmtMiles(r.dueMileage):'')+'</div></div><span class="vh-chip '+(reminderState(r,d.vehicle)==='Completed'?'good':reminderState(r,d.vehicle)==='Due now'?'warn':'')+'">'+reminderState(r,d.vehicle)+'</span></div>'+(r.notes?'<p class="vh-record-body">'+esc(r.notes)+'</p>':'')+'<div class="vh-record-actions">'+(r.status!=='done'?'<button class="vh-secondary" onclick="vhCompleteReminder(\''+esc(r.id)+'\')" data-help-id="THA-HLP-0147">Mark Complete</button>':'')+'</div></article>').join(''):'<div class="vh-empty"><strong>No reminders yet</strong>Add an MOT, insurance renewal or service reminder.</div>')+'</section>';
}
function galleryMarkup(d){
 return '<section class="vh-panel"><div class="vh-section-title"><div><h3>Photo Gallery</h3><p class="vh-muted">Keep photos of the vehicle, repairs and replaced parts.</p></div><label class="vh-primary" data-help-id="THA-HLP-0148" style="display:inline-flex;align-items:center;gap:6px">＋ Upload Photos<input type="file" accept="image/*" multiple hidden onchange="vhUploadPhotos(this.files)"></label></div>'+(d.photos.length?'<div class="vh-gallery">'+d.photos.map(p=>'<div class="vh-gallery-item"><img src="'+urlFor(p.blob)+'" alt="'+esc(p.name)+'"><button onclick="vhSetCover(\''+esc(p.id)+'\')" data-help-id="THA-HLP-0148">Set as cover</button></div>').join('')+'</div>':'<div class="vh-empty"><strong>No photos yet</strong>Upload photos of the vehicle or repair work.</div>')+'</section>';
}
window.openVehicleHistory=async function(){
 const launcher=$('appLauncher'),root=$('vehicleHistoryApp');if(!root||!launcher)return;
 launcher.hidden=true;root.hidden=false;document.body.classList.add('vehicle-history-open');state.page='list';state.vehicleId=null;
 try{await openDB();await render();window.scrollTo(0,0);}catch(e){root.innerHTML=shell(topbar('closeVehicleHistory()','Main Menu')+'<div class="vh-alert"><strong>Vehicle History storage is unavailable.</strong><p>'+esc(e.message||e)+'</p></div>');}
};
window.closeVehicleHistory=function(){
 const launcher=$('appLauncher'),root=$('vehicleHistoryApp');if(root)root.hidden=true;if(launcher)launcher.hidden=false;document.body.classList.remove('vehicle-history-open');clearUrls();window.scrollTo(0,0);helpAttach();
};
window.renderVehicleHistory=render;
window.vhNewVehicle=function(){state.page='form';state.editingId=null;state.formVehicle={};render();};
window.vhEditVehicle=async function(){const v=await getOne('vehicles',state.vehicleId);state.page='form';state.editingId=v.id;state.formVehicle=v;render();};
window.vhCancelVehicleForm=function(){state.page=state.vehicleId?'detail':'list';render();};
window.vhBackToList=function(){state.page='list';state.vehicleId=null;state.tab='overview';render();};
window.vhOpenVehicle=function(id){state.vehicleId=id;state.page='detail';state.tab='overview';render();};
window.vhSetTab=function(tab){if(!TABS.some(x=>x[0]===tab))return;state.tab=tab;render();};
window.vhSaveVehicle=async function(){
 const name=$('vhName')?.value.trim(),registration=$('vhReg')?.value.trim().toUpperCase();if(!name||!registration){alert('Enter the vehicle name and registration number.');return;}
 const old=state.formVehicle||{},file=$('vhVehiclePhoto')?.files?.[0];
 const data={id:state.editingId||undefined,name,registration,make:$('vhMake').value.trim(),model:$('vhModel').value.trim(),year:$('vhYear').value.trim(),currentMileage:Number($('vhMiles').value||old.currentMileage||0),vin:$('vhVin').value.trim(),fuel:$('vhFuel').value.trim(),colour:$('vhColour').value.trim(),photoBlob:file||old.photoBlob||null,photoName:file?.name||old.photoName||'',photoType:file?.type||old.photoType||''};
 try{const wasNew=!state.editingId;const v=await saveVehicle(data);if(wasNew&&Number(v.currentMileage)>0)await saveMileageRecord(v.id,v.currentMileage,today(),'initial','Initial mileage when vehicle was added');state.vehicleId=v.id;state.page='detail';state.tab='overview';state.editingId=null;await render();}catch(e){alert('Vehicle could not be saved: '+e.message);}
};
window.vhToggleForm=function(type){const el=$('vh'+type[0].toUpperCase()+type.slice(1)+'Form');if(el)el.classList.toggle('vh-hidden');};
window.vhSaveService=async function(){
 const title=$('vhServiceTitle').value.trim(),date=$('vhServiceDate').value,miles=$('vhServiceMiles').value,work=$('vhServiceWork').value.trim();
 if(!title||!date||miles===''||!work){alert('Complete the service title, date, mileage and work carried out.');return;}
 try{
  const record={id:uid(),vehicleId:state.vehicleId,title,date,mileage:Number(miles),type:$('vhServiceType').value,workDone:work,workshop:$('vhServiceWorkshop').value.trim(),notes:$('vhServiceNotes').value.trim(),createdAt:new Date().toISOString()};
  await putOne('services',record);await saveMileageRecord(state.vehicleId,miles,date,'service','Mileage recorded with '+title);
  const file=$('vhServiceInvoice').files[0];if(file){const doc={id:uid(),vehicleId:state.vehicleId,category:'Service Invoice',title:title+' — Invoice',name:file.name,type:file.type,size:file.size,blob:file,serviceId:record.id,date,createdAt:new Date().toISOString()};await putOne('documents',doc);record.invoiceDocumentId=doc.id;await putOne('services',record);}
  const nextDate=$('vhNextServiceDate').value,nextMiles=$('vhNextServiceMiles').value;
  if(nextDate||nextMiles){await putOne('reminders',{id:uid(),vehicleId:state.vehicleId,title:'Next service',type:'Next Service',dueDate:nextDate,dueMileage:nextMiles?Number(nextMiles):null,status:'open',notes:'Added from service record dated '+date,createdAt:new Date().toISOString()});}
  await render();
 }catch(e){alert('Service record could not be fully saved: '+e.message+'. Check the record before entering it again.');}
};
window.vhSaveMileage=async function(){
 const date=$('vhMileageDate').value,miles=$('vhMileageValue').value;if(!date||miles===''){alert('Enter the date and mileage reading.');return;}
 try{await saveMileageRecord(state.vehicleId,miles,date,'manual',$('vhMileageNotes').value.trim());await render();}catch(e){alert('Mileage could not be saved: '+e.message);}
};
window.vhSaveDocument=async function(){
 const file=$('vhDocFile').files[0],title=$('vhDocTitle').value.trim();if(!file||!title){alert('Choose a file and enter a document title.');return;}
 if(!(file.type.startsWith('image/')||file.type==='application/pdf')){alert('Choose an image or PDF file.');return;}
 try{await putOne('documents',{id:uid(),vehicleId:state.vehicleId,category:$('vhDocCategory').value,title,name:file.name,type:file.type,size:file.size,blob:file,provider:$('vhDocProvider').value.trim(),policyNumber:$('vhDocPolicy').value.trim(),date:$('vhDocStart').value,expiryDate:$('vhDocExpiry').value,notes:$('vhDocNotes').value.trim(),createdAt:new Date().toISOString()});await render();}catch(e){alert('Document could not be saved: '+e.message);}
};
window.vhReplaceDocument=async function(id,file){
 if(!file)return;
 if(!(file.type.startsWith('image/')||file.type==='application/pdf')){alert('Choose an image or PDF file.');return;}
 try{const doc=await getOne('documents',id);if(!doc)throw new Error('Document record was not found.');doc.blob=file;doc.name=file.name;doc.type=file.type;doc.size=file.size;doc.updatedAt=new Date().toISOString();await putOne('documents',doc);await render();}catch(e){alert('Document file could not be replaced: '+e.message);}
};
window.vhSaveReminder=async function(){
 const title=$('vhReminderTitle').value.trim();if(!title){alert('Enter a reminder title.');return;}
 try{await putOne('reminders',{id:uid(),vehicleId:state.vehicleId,title,type:$('vhReminderType').value,dueDate:$('vhReminderDate').value,dueMileage:$('vhReminderMiles').value?Number($('vhReminderMiles').value):null,notes:$('vhReminderNotes').value.trim(),status:'open',createdAt:new Date().toISOString()});await render();}catch(e){alert('Reminder could not be saved: '+e.message);}
};
window.vhCompleteReminder=async function(id){try{const r=await getOne('reminders',id);if(!r)return;r.status='done';r.completedAt=new Date().toISOString();await putOne('reminders',r);await render();}catch(e){alert('Reminder status could not be updated: '+e.message);}};
window.vhUploadPhotos=async function(files){
 const list=Array.from(files||[]);if(!list.length)return;
 try{for(const file of list){if(!file.type.startsWith('image/'))continue;await putOne('photos',{id:uid(),vehicleId:state.vehicleId,name:file.name,type:file.type,size:file.size,blob:file,date:today(),createdAt:new Date().toISOString()});}state.tab='gallery';await render();}catch(e){alert('One or more photos could not be saved: '+e.message);}
};
window.vhSetCover=async function(id){try{const p=await getOne('photos',id),v=await getOne('vehicles',state.vehicleId);if(!p||!v)return;v.photoBlob=p.blob;v.photoName=p.name;v.photoType=p.type;v.updatedAt=new Date().toISOString();await putOne('vehicles',v);await render();}catch(e){alert('Cover photo could not be updated: '+e.message);}};
window.vhDownloadFile=async function(store,id){try{const item=await getOne(store,id);if(!item||!item.blob)throw new Error('The saved file could not be found.');const url=URL.createObjectURL(item.blob),a=document.createElement('a');a.href=url;a.download=item.name||item.title||'vehicle-document';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}catch(e){alert('File could not be opened: '+e.message);}};
async function blobToDataUrl(blob){
 return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(reader.error||new Error('A file could not be read for backup.'));reader.readAsDataURL(blob);});
}
async function serialiseBackupRecord(record){
 const out={...record};
 for(const key of ['blob','photoBlob'])if(out[key] instanceof Blob)out[key]={__thaVehicleBlob:true,dataUrl:await blobToDataUrl(out[key]),type:out[key].type||'application/octet-stream'};
 return out;
}
function restoreBackupBlob(value){
 if(!value||value.__thaVehicleBlob!==true||typeof value.dataUrl!=='string'||!value.dataUrl.startsWith('data:'))throw new Error('The backup contains an invalid file attachment.');
 const comma=value.dataUrl.indexOf(','),header=value.dataUrl.slice(0,comma),base64=value.dataUrl.slice(comma+1);
 if(comma<0||!header.includes(';base64'))throw new Error('The backup file attachment is not valid base64 data.');
 const raw=atob(base64),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return new Blob([bytes],{type:value.type||header.slice(5).split(';')[0]||'application/octet-stream'});
}
function deserialiseBackupRecord(record){
 const out={...record};
 for(const key of ['blob','photoBlob'])if(out[key]&&out[key].__thaVehicleBlob===true)out[key]=restoreBackupBlob(out[key]);
 return out;
}
window.vhExportBackup=async function(){
 try{
  const stores={};
  for(const name of STORE_NAMES){const rows=await getAll(name);stores[name]=await Promise.all(rows.map(serialiseBackupRecord));}
  const pkg={format:'tha-vehicle-history-backup-v1',schemaVersion:1,createdAt:new Date().toISOString(),database:DB_NAME,stores};
  const blob=new Blob([JSON.stringify(pkg)],{type:'application/json'});
  const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download='Vehicle-History-Backup-'+today()+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  alert('Vehicle History backup file created. Save it in a safe location. This backup contains only Vehicle History records and attachments.');
 }catch(e){alert('Vehicle History backup could not be created: '+e.message);}
};
window.vhRestoreBackup=async function(file){
 if(!file)return;
 try{
  const text=await file.text(),pkg=JSON.parse(text);
  if(!pkg||pkg.format!=='tha-vehicle-history-backup-v1'||pkg.schemaVersion!==1||!pkg.stores)throw new Error('This is not a supported Vehicle History backup file.');
  const stores={};
  for(const name of STORE_NAMES){if(!Array.isArray(pkg.stores[name]))throw new Error('The backup is missing the '+name+' records.');stores[name]=pkg.stores[name].map(deserialiseBackupRecord);}
  const vehicleIds=new Set(stores.vehicles.map(v=>v.id));
  if(vehicleIds.size!==stores.vehicles.length||stores.vehicles.some(v=>typeof v.id!=='string'||!v.id))throw new Error('The backup contains duplicate or invalid vehicle IDs.');
  for(const name of STORE_NAMES.slice(1)){
   const ids=new Set();
   for(const row of stores[name]){if(!row||typeof row.id!=='string'||!row.id||ids.has(row.id)||!vehicleIds.has(row.vehicleId))throw new Error('The '+name+' records contain duplicate IDs or refer to a missing vehicle.');ids.add(row.id);}
  }
  if(!confirm('Restore this Vehicle History backup? This replaces all current Vehicle History vehicles, records and attachments on this device. Accountancy data is not changed.'))return;
  const db=await openDB();
  await new Promise((resolve,reject)=>{
   const tx=db.transaction(STORE_NAMES,'readwrite');
   for(const name of STORE_NAMES){const store=tx.objectStore(name);store.clear();stores[name].forEach(row=>store.put(row));}
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Vehicle History restore failed.'));tx.onabort=()=>reject(tx.error||new Error('Vehicle History restore was cancelled.'));
  });
  state.page='list';state.vehicleId=null;state.tab='overview';await render();
  alert('Vehicle History backup restored successfully. Accountancy data was not changed.');
 }catch(e){alert('Vehicle History backup could not be restored: '+e.message);}
};
window.THAVehicleHistoryV1=Object.freeze({version:'R95',database:DB_NAME,version:DB_VERSION,open:openDB,list:listVehicles,getBundle:bundle,stores:STORE_NAMES.slice(),isolated:true});
})();