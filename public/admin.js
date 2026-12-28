'use strict';

(() => {

 const $=selector=>document.querySelector(selector);

 const state={
token:localStorage.getItem('ee_token'),
    user:null,
    eventId:null,
    attendeePage:1,
    attendeeTotalPages:1,
    attendeeQuery:'',
    checkin:'all',
    busy:false
  }
;

 const headers=()=>({
Accept:'application/json',
    ...(state.token?{
Authorization:'Bearer '+state.token
    }
:{

    }
)
  }
);

 async function request(path,
  options={

  }
) {

  const response=await fetch('/api'+path,
    {
...options,
      headers:{
...headers(),
        ...(options.body?{
'Content-Type':'application/json'
        }
:{

        }
),
        ...(options.headers||{

        }
)
      }

    }
);

  const type=response.headers.get('content-type')||'';

  const data=type.includes('application/json')?await response.json():await response.text();

  if(!response.ok)throw new Error(data.error||'Request failed ('+response.status+').');

  return data;

  }

 function escapeHtml(value){
return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;
    ',"'":'&#39;'}[char]));}
 function toast(message){const node=$('#toast');node.textContent=message;node.classList.add('visible');window.clearTimeout(toast.timer);toast.timer=window.setTimeout(()=>node.classList.remove('visible'),3200);}
 function setBusy(button,busy,label){if(!button)return;button.disabled=busy;button.dataset.original=button.dataset.original||button.textContent;button.textContent=busy?'Working…':(label||button.dataset.original);}
 function selectedEvent(){return state.eventId?'/operations/events/'+state.eventId:'';}
 function metric(label,value,detail){return '<article class="metric"><span>'+escapeHtml(label)+'</span><strong>'+escapeHtml(value)+'</strong><small>'+escapeHtml(detail||'')+'</small></article>';}
 async function start(){
  if(!state.token){location.href='/';return;}
  try{
   const profile=await request('/auth/me');state.user=profile.user;
   if(state.user.role!=='admin'){toast('Admin access is required.');window.setTimeout(()=>location.href='/',1200);return;}
   $('#identity').textContent=state.user.name+' · Organizer';
   await loadEvents();
  }catch(error){toast(error.message);if(/sign in|token/i.test(error.message))window.setTimeout(()=>location.href='/',1200);}
 }
 async function loadEvents(){
  const data=await request('/operations/events/summary?page=1&limit=100');
  const select=$('#eventSelect');select.innerHTML='<option value="">Select an event</option>'+data.items.map(event=>'<option value="'+event.id+'">'+escapeHtml(event.title)+' · '+escapeHtml(event.event_date)+'</option>').join('');
  if(data.items.length){state.eventId=String(data.items[0].id);select.value=state.eventId;await refreshAll();}
  else toast('Create an event before using organizer operations.');
 }
 async function refreshAll(){
  if(!state.eventId)return;
  await Promise.allSettled([loadDashboard(),loadAttendees(),loadWaitlist(),loadFeedback(),loadAudit(),loadSessions()]);
 }
 async function loadDashboard(){
  const data=await request(selectedEvent()+'/dashboard');
  const fill=data.registrations.fillRate,check=data.registrations.total?Math.round(data.attendance.checkedIn/data.registrations.total*100):0;
  $('#metricGrid').innerHTML=metric('Registrations',data.registrations.total,data.event.capacity+' total capacity')+metric('Checked in',data.attendance.checkedIn,data.attendance.notCheckedIn+' still expected')+metric('Seats remaining',data.registrations.remaining,'Available capacity')+metric('Waitlist',data.waitlist.waiting,'Waiting for a seat');
  $('#fillLabel').textContent=fill.toFixed(1)+'%';$('#fillBar').style.width=Math.min(100,fill)+'%';
  $('#checkinPercent').textContent=check+'%';$('#checkinCaption').textContent=data.attendance.checkedIn+' of '+data.registrations.total+' attendees checked in';$('#checkinBar').style.width=check+'%';
 }
 async function loadAttendees(){
  const query=new URLSearchParams({page:String(state.attendeePage),limit:'20',checkin:state.checkin});
  if(state.attendeeQuery)query.set('q',state.attendeeQuery);
  const data=await request(selectedEvent()+'/attendees?'+query);
  state.attendeeTotalPages=Math.max(1,data.pagination.totalPages);
  $('#attendeePage').textContent='Page '+data.pagination.page+' of '+state.attendeeTotalPages+' · '+data.pagination.total+' attendees';
  $('#attendeePrev').disabled=state.attendeePage<=1;$('#attendeeNext').disabled=state.attendeePage>=state.attendeeTotalPages;
  if(!data.items.length){$('#attendeeTable').innerHTML='<p class="empty-state">No attendees match this filter.</p>';return;}
  $('#attendeeTable').innerHTML='<table><thead><tr><th>Attendee</th><th>Registered</th><th>Check-in</th><th>Action</th></tr></thead><tbody>'+data.items.map(person=>{
   const checked=Boolean(person.checked_in_at);
   return '<tr><td><strong>'+escapeHtml(person.name)+'</strong><small>'+escapeHtml(person.email)+'</small></td><td>'+escapeHtml(new Date(person.registered_at).toLocaleString())+'</td><td><span class="status '+(checked?'done':'pending')+'">'+(checked?'Checked in':'Expected')+'</span></td><td><button class="'+(checked?'secondary-button':'small-primary')+'" data-checkin="'+person.registration_id+'" data-action="'+(checked?'undo':'checkin')+'">'+(checked?'Undo':'Check in')+'</button></td></tr>';
  }).join('')+'</tbody></table>';
 }
 async function loadWaitlist(){
  const data=await request(selectedEvent()+'/waitlist?page=1&limit=100');
  if(!data.items.length){$('#waitlistTable').innerHTML='<p class="empty-state">The waitlist is empty.</p>';$('#promoteNext').disabled=true;return;}
  $('#promoteNext').disabled=false;
  $('#waitlistTable').innerHTML='<table><thead><tr><th>Queue</th><th>Attendee</th><th>Joined</th><th>Status</th></tr></thead><tbody>'+data.items.map((person,index)=>'<tr><td>#'+(index+1)+'</td><td><strong>'+escapeHtml(person.name)+'</strong><small>'+escapeHtml(person.email)+'</small></td><td>'+escapeHtml(new Date(person.joined_at).toLocaleString())+'</td><td><span class="status '+(person.status==='waiting'?'pending':'done')+'">'+escapeHtml(person.status)+'</span></td></tr>').join('')+'</tbody></table>';
 }
 async function loadSessions(){
  const data=await request(selectedEvent()+'/sessions');
  if(!data.sessions.length){$('#sessionTable').innerHTML='<p class="empty-state">No sessions scheduled for this event yet.</p>';return;}
  $('#sessionTable').innerHTML='<table><thead><tr><th>Session</th><th>Speaker / room</th><th>Time</th><th>Seats</th><th>Action</th></tr></thead><tbody>'+data.sessions.map(item=>'<tr><td><strong>'+escapeHtml(item.title)+'</strong><small>'+escapeHtml(item.description)+'</small></td><td>'+escapeHtml(item.speaker)+'<small>'+escapeHtml(item.room)+'</small></td><td>'+escapeHtml(new Date(item.starts_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}))+' – '+escapeHtml(new Date(item.ends_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}))+'</td><td>'+item.booked+'/'+item.capacity+'<small>'+item.remaining+' available</small></td><td><button class="secondary-button" data-remove-session="'+item.id+'">Delete</button></td></tr>').join('')+'</tbody></table>';
 }
 async function createSession(event){
  event.preventDefault();const form=event.currentTarget,button=form.querySelector('button[type=submit]'),values=Object.fromEntries(new FormData(form));
  values.capacity=Number(values.capacity);values.startsAt=values.startsAt;values.endsAt=values.endsAt;
  setBusy(button,true);
  try{await request(selectedEvent()+'/sessions',{method:'POST',body:JSON.stringify(values)});form.reset();toast('Session added to the agenda.');await loadSessions();}
  catch(error){toast(error.message);}finally{setBusy(button,false);}
 }
 async function removeSession(button){
  if(!window.confirm('Delete this session? Sessions with attendee bookings cannot be deleted.'))return;
  setBusy(button,true);
  try{await request('/operations/sessions/'+button.dataset.removeSession,{method:'DELETE'});toast('Session deleted.');await loadSessions();}
  catch(error){toast(error.message);}finally{setBusy(button,false);}
 }
 async function loadFeedback(){
  const data=await request(selectedEvent()+'/feedback?page=1&limit=50');
  const average=data.summary.average;
  $('#ratingSummary').textContent=data.summary.responses?(average+' / 5 · '+data.summary.responses+' responses'):'No feedback yet';
  if(!data.items.length){$('#feedbackTable').innerHTML='<p class="empty-state">No feedback has been submitted yet.</p>';return;}
  $('#feedbackTable').innerHTML='<table><thead><tr><th>Attendee</th><th>Rating</th><th>Comment</th><th>Submitted</th></tr></thead><tbody>'+data.items.map(item=>'<tr><td>'+escapeHtml(item.name)+'</td><td><span class="rating-stars">'+('★'.repeat(item.rating))+('☆'.repeat(5-item.rating))+'</span></td><td class="comment-cell">'+escapeHtml(item.comment||'—')+'</td><td>'+escapeHtml(new Date(item.created_at).toLocaleDateString())+'</td></tr>').join('')+'</tbody></table>';
 }
 async function loadAudit(){
  const data=await request(selectedEvent()+'/audit?page=1&limit=30');
  if(!data.items.length){$('#auditTable').innerHTML='<p class="empty-state">No activity recorded yet.</p>';return;}
  $('#auditTable').innerHTML=data.items.map(item=>'<article class="activity-item"><span class="activity-dot"></span><div><strong>'+escapeHtml(item.action.replace(/[._]/g,' '))+'</strong><p>'+escapeHtml(item.actor_name||'System')+' · '+escapeHtml(item.entity_type)+' #'+escapeHtml(item.entity_id??'—')+'</p><small>'+escapeHtml(new Date(item.created_at).toLocaleString())+'</small></div></article>').join('');
 }
 async function checkinAction(button){
  const id=button.dataset.checkin,undo=button.dataset.action==='undo';
  setBusy(button,true);
  try{await request('/operations/registrations/'+id+'/check-in',{method:undo?'DELETE':'POST',...(undo?{}:{body:JSON.stringify({})})});toast(undo?'Check-in reversed.':'Attendee checked in.');await Promise.all([loadAttendees(),loadDashboard(),loadAudit()]);}
  catch(error){toast(error.message);}finally{setBusy(button,false);}
 }
 async function promote(){
  const button=$('#promoteNext');setBusy(button,true);
  try{const result=await request(selectedEvent()+'/waitlist/promote',{method:'POST',body:JSON.stringify({})});toast(result.promoted?'Next attendee promoted successfully.':'No promotion possible: no available seat or no waiting attendee.');await Promise.all([loadDashboard(),loadWaitlist(),loadAudit()]);}
  catch(error){toast(error.message);}finally{setBusy(button,false);}
 }
 async function publish(event){
  event.preventDefault();const form=event.currentTarget,button=form.querySelector('button[type=submit]'),values=Object.fromEntries(new FormData(form));
  setBusy(button,true);
  try{await request(selectedEvent()+'/announcements',{method:'POST',body:JSON.stringify(values)});form.reset();$('#announcementStatus').textContent='Announcement published in EventEase.';toast('Announcement published.');await loadAudit();}
  catch(error){toast(error.message);}finally{setBusy(button,false);}
 }
 function downloadAttendees(){
  if(!state.eventId)return;
  const anchor=document.createElement('a');anchor.href='/api/operations/events/'+state.eventId+'/attendees.csv';anchor.download='event-attendees.csv';
  // Fetch with the bearer token; do not expose credentials in a URL.
  request('/operations/events/'+state.eventId+'/attendees.csv').then(async data=>{
   const blob=new Blob([data],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='event-attendees.csv';link.click();URL.revokeObjectURL(url);
  }).catch(error=>toast(error.message));
 }
 $('#eventSelect').addEventListener('change',async event=>{state.eventId=event.target.value;state.attendeePage=1;await refreshAll();});
 $('#attendeeSearch').addEventListener('input',event=>{window.clearTimeout(state.searchTimer);state.searchTimer=window.setTimeout(()=>{state.attendeeQuery=event.target.value.trim();state.attendeePage=1;loadAttendees().catch(error=>toast(error.message));},250);});
 $('#checkinFilter').addEventListener('change',event=>{state.checkin=event.target.value;state.attendeePage=1;loadAttendees().catch(error=>toast(error.message));});
 $('#attendeePrev').addEventListener('click',()=>{if(state.attendeePage>1){state.attendeePage--;loadAttendees().catch(error=>toast(error.message));}});
 $('#attendeeNext').addEventListener('click',()=>{if(state.attendeePage<state.attendeeTotalPages){state.attendeePage++;loadAttendees().catch(error=>toast(error.message));}});
 $('#attendeeTable').addEventListener('click',event=>{const button=event.target.closest('[data-checkin]');if(button)checkinAction(button);});
 $('#promoteNext').addEventListener('click',promote);$('#announcementForm').addEventListener('submit',publish);$('#exportAttendees').addEventListener('click',downloadAttendees);$('#sessionForm').addEventListener('submit',createSession);$('#sessionTable').addEventListener('click',event=>{const button=event.target.closest('[data-remove-session]');if(button)removeSession(button);});
 $('#signout').addEventListener('click',()=>{localStorage.removeItem('ee_token');localStorage.removeItem('ee_user');location.href='/';});
 $('#sectionNav').addEventListener('click',event=>{const link=event.target.closest('a');if(!link)return;$('#sectionNav').querySelectorAll('a').forEach(item=>item.classList.toggle('active',item===link));});
 start();
})();
