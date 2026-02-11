"use client";
import React, { useState, useEffect, useRef } from 'react';
import { MessageOutlined, CloseOutlined, SendOutlined } from '@ant-design/icons';
import { motion, AnimatePresence } from 'framer-motion';
import './LiveChat.css';

const LiveChat = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [inputValue, setInputValue] = useState('');
    const chatBodyRef = useRef(null);
    
    // ডেমো স্বাগত বার্তা
    useEffect(() => {
        if (isOpen && messages.length === 0) {
            setTimeout(() => {
                setMessages([{
                    id: 1,
                    sender: 'admin',
                    text: 'Hello! How can we help you today?'
                }]);
            }, 1000);
        }
    }, [isOpen, messages.length]);

    // নতুন বার্তা এলে স্বয়ংক্রিয়ভাবে স্ক্রল করা
    useEffect(() => {
        if (chatBodyRef.current) {
            chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSendMessage = (e) => {
        e.preventDefault();
        if (inputValue.trim() === '') return;
        
        const userMessage = {
            id: messages.length + 1,
            sender: 'user',
            text: inputValue
        };
        setMessages(prev => [...prev, userMessage]);
        setInputValue('');

        // ডেমো অ্যাডমিন উত্তর
        setTimeout(() => {
            const adminReply = {
                id: messages.length + 2,
                sender: 'admin',
                text: 'Thank you for your message. An agent will be with you shortly.'
            };
            setMessages(prev => [...prev, adminReply]);
        }, 1500);
    };

    return (
        <>
            <motion.div
                className="live-chat-beacon"
                onClick={() => setIsOpen(!isOpen)}
                whileHover={{ scale: 1.1 }}
                animate={!isOpen ? { scale: [1, 1.05, 1], transition: { repeat: Infinity, duration: 3 } } : {}}
            >
                <MessageOutlined />
            </motion.div>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        className="live-chat-window"
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 50 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    >
                        <header className="chat-header">
                            <h3>Live Support</h3>
                            <button onClick={() => setIsOpen(false)}><CloseOutlined /></button>
                        </header>
                        <div className="chat-body" ref={chatBodyRef}>
                            {messages.map(msg => (
                                <div key={msg.id} className={`chat-message ${msg.sender}`}>
                                    <p>{msg.text}</p>
                                </div>
                            ))}
                        </div>
                        <form className="chat-input-form" onSubmit={handleSendMessage}>
                            <input
                                type="text"
                                placeholder="Type your message..."
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                            />
                            <button type="submit"><SendOutlined /></button>
                        </form>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};
export default LiveChat;