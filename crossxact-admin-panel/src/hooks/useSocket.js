// src/hooks/useSocket.js
import { useEffect, useState } from 'react';
import io from 'socket.io-client';

const SOCKET_URL = 'http://localhost:5000'; // আপনার ব্যাকএন্ডের URL

export const useSocket = () => {
    const [socket, setSocket] = useState(null);

    useEffect(() => {
        const newSocket = io(SOCKET_URL, {
            transports: ['websocket', 'polling']
        });

        setSocket(newSocket);

        return () => newSocket.close();
    }, []);

    return socket;
};