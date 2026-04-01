import { Server } from "socket.io";

let connections = {}
let messages = {}
let timeOnline = {}

 export const intializeSocket = (server) => {
    const io = new Server(server, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"],
            allowedHeaders: ["*"],
            credentials: true
        }
    });


    io.on("connection", (socket) => {
        socket.on("join-call", (path) => {
            if (connections[path] === undefined) {
                connections[path] = [];
            }

            const existingUsers = [...connections[path]];

            // Notify existing participants about the new user
            existingUsers.forEach((existingId) => {
                io.to(existingId).emit("user-joined", socket.id, [socket.id]);
            });

            // Let the joining user know who’s already in the room
            socket.emit("user-joined", socket.id, existingUsers);

            connections[path].push(socket.id);
            timeOnline[socket.id] = Date.now();

            // Send chat history to the joining user
            if (messages[path] && Array.isArray(messages[path])) {
                messages[path].forEach((msg) => {
                    socket.emit("chat-message", msg.sender, msg.data, msg["socket-id-sender"]);
                });
            }
        })

        socket.on("signal", (toId, message) => {
            io.to(toId).emit("signal", socket.id, message);
        })

        socket.on("chat-message", (data, sender) => {
            const [matchingRoom, found] = Object.entries(connections)
                .reduce(([room, isFound], [roomKey, roomValue]) => {
                    if (!isFound && roomValue.includes(socket.id)) {
                        return [roomKey, true];
                    }
                    return [room, isFound];
                }, ['', false]);

            if (found === true) {
                if (messages[matchingRoom] === undefined) {
                    messages[matchingRoom] = [];
                }
                messages[matchingRoom].push({'sender': sender, 'data': data, 'socket-id-sender': socket.id});
                console.log("message", sender, ":", sender, data);

                connections[matchingRoom].forEach((elem) => {
                    io.to(elem).emit("chat-message", sender, data, socket.id);
                });
            }
        })

        socket.on("disconnect", () => {
            var diffTime = Math.abs(timeOnline[socket.id] - new Date());

            var key;

            for (const [k, v] of JSON.parse(JSON.stringify(Object.entries(connections)))) {
                for (let a = 0; a < v.length; ++a) {
                    if (v[a] === socket.id) {
                        key = k;

                        for (let a = 0; a < connections[key].length; ++a) {
                            io.to(connections[key][a]).emit("user-left", socket.id);
                        }
                        var index = connections[key].indexOf(socket.id);

                        connections[key].splice(index, 1);

                        if (connections[key].length === 0) {
                            delete connections[key];
                        }
                    }
                }
            }
        })
    })
    return io;
}


