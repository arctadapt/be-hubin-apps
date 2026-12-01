const { fn, col, QueryTypes, Op } = require('sequelize');
const {
  sequelize,
  User,
  Alumni,
  Company,
  Job,
  Apply,
  Event,
  EventParticipant,
  Announcement,
  Category,
  JobWishlist,
  Document,
  Expertise,
  Education,
  Certification,
  WorkExperience,
  OrganizationExperience,
  Notification,
} = require('../models');
const { APPLY_STATUS } = require('../utils/ApplyStatus');

const ACTIVE = { deletedAt: null };
const TOP_MAJOR_LIMIT = 5;
const RECENT_LIMIT = 5;

// Lowongan yang masih bisa dilamar: aktif dan berada dalam periode pendaftaran
const openJobCondition = () => {
  const now = new Date();

  return {
    ...ACTIVE,
    isActive: true,
    start_date: { [Op.lte]: now },
    end_date: { [Op.gte]: now },
  };
};

// Hasil agregasi [{ status, total }] diubah menjadi { pending: 0, reviewed: 0, ... }
const toStatusCounts = (rows) => {
  const counts = Object.fromEntries(
    Object.values(APPLY_STATUS).map((status) => [status, 0])
  );
  rows.forEach(({ status, total }) => {
    counts[status] = Number(total);
  });

  return { total: Object.values(counts).reduce((a, b) => a + b, 0), ...counts };
};

const countApplyByStatus = async ({ where = {}, include = [] } = {}) => {
  const rows = await Apply.findAll({
    attributes: ['status', [fn('COUNT', col('Apply.id')), 'total']],
    where: { ...ACTIVE, ...where },
    include,
    group: ['Apply.status'],
    raw: true,
  });

  return toStatusCounts(rows);
};

const countUsersByRole = async () => {
  const rows = await sequelize.query(
    `SELECT r.role_name AS role, COUNT(u.id) AS total
     FROM roles r
     LEFT JOIN user_roles ur ON ur.role_id = r.id
     LEFT JOIN users u ON u.id = ur.user_id AND u."deletedAt" IS NULL
     GROUP BY r.role_name`,
    { type: QueryTypes.SELECT }
  );

  const byRole = Object.fromEntries(rows.map(({ role, total }) => [role, Number(total)]));
  return { total: Object.values(byRole).reduce((a, b) => a + b, 0), by_role: byRole };
};

const getAlumniMasterStatistics = async () => {
  const [total, registered, topMajors] = await Promise.all([
    Alumni.count({ where: ACTIVE }),
    Alumni.count({ where: { ...ACTIVE, user_id: { [Op.ne]: null } } }),
    Alumni.findAll({
      attributes: ['major', [fn('COUNT', col('id')), 'total']],
      where: ACTIVE,
      group: ['major'],
      order: [[fn('COUNT', col('id')), 'DESC']],
      limit: TOP_MAJOR_LIMIT,
      raw: true,
    }),
  ]);

  return {
    total,
    registered,
    unregistered: total - registered,
    top_majors: topMajors.map(({ major, total: count }) => ({ major, total: Number(count) })),
  };
};

const getJobStatistics = async (where = {}) => {
  const [total, active, open] = await Promise.all([
    Job.count({ where: { ...ACTIVE, ...where } }),
    Job.count({ where: { ...ACTIVE, ...where, isActive: true } }),
    Job.count({ where: { ...openJobCondition(), ...where } }),
  ]);

  return { total, active, open };
};

let self = {};

self.getAdminStatistics = async () => {
  const [users, alumniMaster, jobs, applies, events, announcements, categories] =
    await Promise.all([
      countUsersByRole(),
      getAlumniMasterStatistics(),
      getJobStatistics(),
      countApplyByStatus(),
      Event.count({ where: ACTIVE }),
      Announcement.count({ where: ACTIVE }),
      Category.count({ where: ACTIVE }),
    ]);

  return { users, alumni_master: alumniMaster, jobs, applies, events, announcements, categories };
};

self.getHubinStatistics = async () => {
  const [alumniMaster, companies, jobs, applies, events, announcements] =
    await Promise.all([
      getAlumniMasterStatistics(),
      Company.count({ where: ACTIVE }),
      getJobStatistics(),
      countApplyByStatus(),
      Event.count({ where: ACTIVE }),
      Announcement.count({ where: ACTIVE }),
    ]);

  return { alumni_master: alumniMaster, companies, jobs, applies, events, announcements };
};

self.getCompanyStatistics = async (user) => {
  const company = await Company.findOne({ where: { user_id: user.id, ...ACTIVE } });
  if (!company) {
    return { jobs: { total: 0, active: 0, open: 0 }, applies: toStatusCounts([]), recent_applies: [] };
  }

  const ownJobs = { association: 'job', required: true, attributes: [], where: { company_id: company.id } };

  const [jobs, applies, recentApplies] = await Promise.all([
    getJobStatistics({ company_id: company.id }),
    countApplyByStatus({ include: [ownJobs] }),
    Apply.findAll({
      attributes: ['id', 'status', 'createdAt'],
      where: ACTIVE,
      include: [
        { association: 'job', required: true, attributes: ['id', 'title'], where: { company_id: company.id } },
        { association: 'user', attributes: ['id', 'first_name', 'last_name'] },
      ],
      order: [['createdAt', 'DESC']],
      limit: RECENT_LIMIT,
    }),
  ]);

  return { jobs, applies, recent_applies: recentApplies };
};

self.getAlumniStatistics = async (user) => {
  const ownRows = { where: { user_id: user.id, ...ACTIVE } };

  const [applies, wishlist, joinedEvents, unreadNotifications, openJobs, profile] =
    await Promise.all([
      countApplyByStatus({ where: { user_id: user.id } }),
      JobWishlist.count({ where: { user_id: user.id } }),
      EventParticipant.count(ownRows),
      Notification.count({ where: { user_id: user.id, ...ACTIVE, readAt: null } }),
      Job.count({ where: openJobCondition() }),
      Promise.all([
        Expertise.count(ownRows),
        Education.count(ownRows),
        Certification.count(ownRows),
        WorkExperience.count(ownRows),
        OrganizationExperience.count(ownRows),
        Document.count(ownRows),
      ]),
    ]);

  const [expertises, educations, certifications, workExperiences, organizationExperiences, documents] = profile;

  return {
    applies,
    wishlist,
    joined_events: joinedEvents,
    unread_notifications: unreadNotifications,
    open_jobs: openJobs,
    profile: {
      expertises,
      educations,
      certifications,
      work_experiences: workExperiences,
      organization_experiences: organizationExperiences,
      documents,
    },
  };
};

const STATISTICS_BY_ROLE = {
  Admin: self.getAdminStatistics,
  Hubin: self.getHubinStatistics,
  Company: self.getCompanyStatistics,
  Alumni: self.getAlumniStatistics,
};

self.getStatistics = async (user) => {
  const getRoleStatistics = STATISTICS_BY_ROLE[user.role];

  return { role: user.role, ...(await getRoleStatistics(user)) };
};

module.exports = self;
