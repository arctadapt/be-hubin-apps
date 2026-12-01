const { saveFile, deleteFileByUrl } = require('../middlewares/UploadFileMiddleware');
const { getPaginationMeta } = require('../utils/Pagination');
const {
  createEvent,
  getEvents,
  softDeleteEvent,
  updateEvent,
  createEventParticipant,
  getEventParticipants,
  getUserParticipatedEvents,
  deleteEventParticipant,
  updateEventParticipant,
} = require('../services/EventService');

let self = {};

self.createEvent = async (req, res, next) => {
  try {
    const event_poster = await saveFile(req.file.buffer, req.file.originalname, req);

    const result = await createEvent(
      req.user,
      { ...req.body, event_poster },
      req.transaction
    );

    res.sendSuccess(result, 'Event created successfully', 201);
  } catch (error) {
    next(error);
  }
};

self.getAllEvents = async (req, res, next) => {
  try {
    const { rows, count } = await getEvents(req.query);
    res.sendSuccess(rows, 'Events fetched successfully', 200, getPaginationMeta(req.query, count));
  } catch (error) {
    next(error);
  }
};

self.softDeleteEvent = async (req, res, next) => {
  try {
    const result = await softDeleteEvent(req.user, req.event, req.transaction);

    res.sendSuccess(result, 'Event deleted successfully');
  } catch (error) {
    next(error);
  }
};

self.updateEvent = async (req, res, next) => {
  try {
    const oldData = req.oldEventData;

    let event_poster = oldData.event_poster;

    const previousPoster = oldData.event_poster;

    if (req.file) {
      event_poster = await saveFile(req.file.buffer, req.file.originalname, req);
    }

    const result = await updateEvent(
      req.user,
      oldData,
      { ...req.body, event_poster },
      req.transaction
    );

    // File lama baru dihapus setelah perubahan database ter-commit
    if (req.file) req.afterCommit(() => deleteFileByUrl(previousPoster));

    res.sendSuccess(result, 'Event updated successfully');
  } catch (error) {
    next(error);
  }
};

self.createEventParticipant = async (req, res, next) => {
  try {
    const result = await createEventParticipant(
      req.user,
      req.body,
      req.transaction
    );

    res.sendSuccess(result, 'You have successfully joined the event', 201);
  } catch (error) {
    next(error);
  }
};

self.getEventParticipants = async (req, res, next) => {
  try {
    const { rows, count } = await getEventParticipants(req.event, req.query, req.transaction);
    res.sendSuccess(rows, 'Event with participants fetched successfully', 200, getPaginationMeta(req.query, count));
  } catch (error) {
    next(error);
  }
};

self.getUserParticipatedEvents = async (req, res, next) => {
  try {
    const result = await getUserParticipatedEvents(req.user, req.transaction);
    res.sendSuccess(result, 'Participated events retrieved successfully');
  } catch (error) {
    next(error);
  }
};

self.deleteEventParticipant = async (req, res, next) => {
  try {
    const result = await deleteEventParticipant(
      req.user,
      req.eventParticipant,
      req.transaction
    );

    res.sendSuccess(result, 'Removed from event successfully');
  } catch (error) {
    next(error);
  }
};

self.updateEventParticipant = async (req, res, next) => {
  try {
    const result = await updateEventParticipant(
      req.user,
      req.eventParticipant,
      req.body,
      req.transaction
    );

    res.sendSuccess(result, 'Event participant updated successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = self;
