const { createAnnouncement, getAnnouncements, getAnnouncementById, updateAnnouncement, deleteAnnouncement } = require('../services/AnnouncementService');
const { saveFile, deleteFileByUrl } = require('../middlewares/UploadFileMiddleware');
const { getPaginationMeta } = require('../utils/Pagination');
const HttpError = require('../utils/HttpError');
let self = {};

self.storeAnnouncement = async (req, res, next) => {
  try {
    const user = req.user;
    const payload = {
      ...req.body,
      user_id: user.id,
    };

    if (req.file) {
      payload.image_path = await saveFile(req.file.buffer, req.file.originalname, req);
    }

    const announcement = await createAnnouncement(user, payload, req.transaction);
    res.sendSuccess(announcement, "Announcement created successfully", 201);
  } catch (error) {
    next(error);
  }
};

self.getAllAnnouncements = async (req, res, next) => {
  try {
    const { rows, count } = await getAnnouncements(req.query, req.transaction);
    res.sendSuccess(rows, 'Announcements fetched successfully', 200, getPaginationMeta(req.query, count));
  } catch (error) {
    next(error);
  }
}

self.getAnnouncementById = async (req, res, next) => {
  try {
    const announcementId = req.params.id;
    const announcement = await getAnnouncementById(announcementId, req.transaction);
    if (!announcement) {
      throw HttpError.notFound('Announcement not found');
    }
    res.sendSuccess(announcement, 'Announcement fetched successfully');
  } catch (error) {
    next(error);
  }
}

self.updateAnnouncement = async (req, res, next) => {
  try {
    const announcement = req.announcement;
    const payload = req.body;

    const previousImage = announcement.image_path;

    if (req.file) {
      payload.image_path = await saveFile(
        req.file.buffer,
        req.file.originalname,
        req
      );
    }

    const updatedAnnouncement = await updateAnnouncement(
      announcement,
      payload,
      req.transaction
    );
    // File lama baru dihapus setelah perubahan database ter-commit
    if (req.file) req.afterCommit(() => deleteFileByUrl(previousImage));

    res.sendSuccess(updatedAnnouncement, "Announcement updated successfully");
  } catch (error) {
    next(error);
  }
};

self.deleteAnnouncement = async (req, res, next) => {
  try {
    const softDelete = await deleteAnnouncement(
      req.announcement,
      req.transaction
    );
    res.sendSuccess(softDelete, "Announcement deleted successfully");
  } catch (error) {
    next(error);
  }
}

module.exports = self;