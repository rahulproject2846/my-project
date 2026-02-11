// src/hooks/useTypewriter.js (v2.0 - Adaptive Speed)

'use client';

import { useState, useEffect } from 'react';

// Options now include an adaptive delay feature
const defaultOptions = { 
  typeSpeed: 70, 
  deleteSpeed: 40, 
  initialDelay: 1500, // Initial wait before deleting
  adaptiveDelay: true, // New feature
  msPerWord: 300, // 300ms per word for adaptive delay
};

export const useTypewriter = (texts = [''], options = {}) => {
    const finalOptions = { ...defaultOptions, ...options };
    const [currentIndex, setCurrentIndex] = useState(0);
    const [displayedText, setDisplayedText] = useState('');
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        // Reset state when the active text changes (for carousel)
        setIsDeleting(false);
        setDisplayedText('');
    }, [currentIndex]);
    
    useEffect(() => {
        if (!texts || texts.length === 0 || !texts[currentIndex]) return;
        
        const currentText = texts[currentIndex];

        // --- নতুন: Adaptive Delay Calculation ---
        let delay = finalOptions.initialDelay;
        if (finalOptions.adaptiveDelay) {
            const wordCount = currentText.split(' ').length;
            delay = finalOptions.msPerWord * wordCount;
        }

        const handleTyping = () => {
            if (isDeleting) {
                setDisplayedText(prev => prev.substring(0, prev.length - 1));
            } else {
                setDisplayedText(prev => currentText.substring(0, prev.length + 1));
            }

            if (!isDeleting && displayedText === currentText) {
                // Wait for the calculated delay before starting to delete
                const deleteTimer = setTimeout(() => setIsDeleting(true), Math.max(delay, finalOptions.initialDelay));
                return () => clearTimeout(deleteTimer);
            } 
            
            if (isDeleting && displayedText === '') {
                setIsDeleting(false);
                // The carousel itself will handle changing the index, this hook just finishes its cycle.
            }
        };

        const speed = isDeleting ? finalOptions.deleteSpeed : finalOptions.typeSpeed;
        const typingTimer = setTimeout(handleTyping, speed);

        return () => clearTimeout(typingTimer);

    }, [displayedText, isDeleting, currentIndex, texts, finalOptions]);

    return displayedText;
};