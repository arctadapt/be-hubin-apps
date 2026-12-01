const express = require('express');
const router = express.Router();
const authRouter = require('./AuthRoute');
const userRouter = require('./UserRoute');
const eventRouter = require('./EventRoute');
const companyRouter = require('./CompanyRoute');
const alumniRouter = require('./AlumniRoute');
const lokerRouter = require('./LokerRoute');
const announcementRouter = require('./AnnouncementRoute');
const notificationRouter = require('./NotificationRoute');
const dashboardRouter = require('./DashboardRoute');
const alumniMasterRouter = require('./AlumniMasterRoute');

router.use('/auth', authRouter);
router.use('/user', userRouter);
router.use('/event', eventRouter);
router.use('/company', companyRouter);
router.use('/alumni', alumniRouter)
router.use('/loker', lokerRouter);
router.use('/announcement', announcementRouter);
router.use('/notification', notificationRouter);
router.use('/dashboard', dashboardRouter);
router.use('/alumni-master', alumniMasterRouter);

module.exports = router;