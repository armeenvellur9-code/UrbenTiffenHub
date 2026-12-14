/**
 * Socket service registry to share the Socket.IO instance.
 */

let ioInstance = null;

const setIO = (io) => {
    ioInstance = io;
};

const getIO = () => ioInstance;

const emitToAdmins = (eventName, payload) => {
    if (ioInstance) {
        ioInstance.to('admins').emit(eventName, payload);
    }
};

module.exports = {
    setIO,
    getIO,
    emitToAdmins
};
