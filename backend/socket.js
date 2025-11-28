// Simple Socket.IO initializer
// Usage examples (put one of these in your main server file):
//
// const http = require('http');
// const app = require('./app'); // your express app
// const server = http.createServer(app);
// const initSocket = require('./socket');
// const io = initSocket(server);
// server.listen(process.env.PORT || 5000);
//
// Or if using app.listen which returns an http.Server:
// const server = app.listen(PORT);
// const io = initSocket(server);

const { Server } = require('socket.io');

function initSocket(server) {
	const io = new Server(server, {
		cors: {
			origin: process.env.FRONTEND_URL || 'http://localhost:3000',
			methods: ['GET', 'POST'],
			credentials: true,
		},
	});

	io.on('connection', (socket) => {
		console.log('Socket connected:', socket.id);

		// Join a room
		socket.on('joinRoom', (room) => {
			socket.join(room);
			socket.to(room).emit('userJoined', { socketId: socket.id, room });
		});

		// Leave a room
		socket.on('leaveRoom', (room) => {
			socket.leave(room);
			socket.to(room).emit('userLeft', { socketId: socket.id, room });
		});

		// Broadcast message to a room or globally if no room provided
		socket.on('sendMessage', ({ room, message, sender }) => {
			const payload = { sender, message, time: Date.now() };
			if (room) io.to(room).emit('message', payload);
			else io.emit('message', payload);
		});

		// Send a private message to a specific socket id
		socket.on('privateMessage', ({ toSocketId, message, sender }) => {
			io.to(toSocketId).emit('privateMessage', { sender, message, time: Date.now(), from: socket.id });
		});

		socket.on('disconnect', (reason) => {
			console.log('Socket disconnected:', socket.id, reason);
		});
	});

	return io;
}

module.exports = initSocket;
