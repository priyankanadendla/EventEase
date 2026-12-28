'use strict';
const router=require('express').Router();
const db=require('../database');
const {auth,admin}=require('../middleware');
const {createEventOperations}=require('../services/eventOperations');
const {toCsv}=require('../utils/csv');
const operations=createEventOperations(db);
router.use(auth);

function run(handler){return(req,res,next)=>{try{return handler(req,res,next);}catch(error){return next(error);}};}
function actor(req){return req.user&&req.user.id;}
function adminOnly(req,res,next){return admin(req,res,next);}

router.get('/events/summary',adminOnly,run((req,res)=>res.json(operations.eventSummary(req.query))));
router.get('/events/:eventId/dashboard',adminOnly,run((req,res)=>res.json(operations.eventDashboard(req.params.eventId))));
router.get('/events/:eventId/attendees',adminOnly,run((req,res)=>res.json(operations.attendeeList(req.params.eventId,req.query))));
router.post('/registrations/:registrationId/check-in',adminOnly,run((req,res)=>res.status(201).json({checkIn:operations.checkIn(req.params.registrationId,actor(req),req.body?.note)})));
router.delete('/registrations/:registrationId/check-in',adminOnly,run((req,res)=>res.json(operations.undoCheckIn(req.params.registrationId,actor(req)))));
router.get('/events/:eventId/waitlist',adminOnly,run((req,res)=>res.json(operations.waitlistForEvent(req.params.eventId,req.query))));
router.post('/events/:eventId/waitlist/promote',adminOnly,run((req,res)=>{const promoted=operations.promoteNext(req.params.eventId,actor(req));return res.json({promoted});}));
router.post('/events/:eventId/announcements',adminOnly,run((req,res)=>res.status(201).json({announcement:operations.createAnnouncement(req.params.eventId,actor(req),req.body||{})})));
router.get('/events/:eventId/feedback',adminOnly,run((req,res)=>res.json(operations.feedbackForEvent(req.params.eventId,req.query))));
router.get('/events/:eventId/audit',adminOnly,run((req,res)=>res.json(operations.auditTrail(req.params.eventId,req.query))));
router.get('/events/:eventId/attendees.csv',adminOnly,run((req,res)=>{
 const first=operations.attendeeList(req.params.eventId,{page:1,limit:100});
 const rows=[...first.items];
 for(let page=2;page<=first.pagination.totalPages;page++)rows.push(...operations.attendeeList(req.params.eventId,{page,limit:100}).items);
 const columns=['registration_id','user_id','name','email','registered_at','checked_in_at'];
 const csv=toCsv(columns,rows);
 res.setHeader('Content-Type','text/csv; charset=utf-8');
 res.setHeader('Content-Disposition','attachment; filename="event-attendees.csv"');
 return res.send('\uFEFF'+csv);
}));
router.post('/events/:eventId/waitlist',run((req,res)=>res.status(201).json({waitlist:operations.joinWaitlist(req.params.eventId,actor(req))})));
router.delete('/events/:eventId/waitlist',run((req,res)=>res.json(operations.leaveWaitlist(req.params.eventId,actor(req)))));
router.get('/events/:eventId/announcements',run((req,res)=>res.json({announcements:operations.announcementsForUser(actor(req),req.params.eventId)})));
router.post('/events/:eventId/feedback',run((req,res)=>res.status(201).json({feedback:operations.submitFeedback(req.params.eventId,actor(req),req.body||{})})));
router.delete('/events/:eventId/registration',run((req,res)=>res.json(operations.cancelRegistration(actor(req),req.params.eventId))));
module.exports=router;
