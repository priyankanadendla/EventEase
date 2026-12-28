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

 function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

