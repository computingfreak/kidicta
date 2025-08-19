class DictationApp {
    constructor() {
        this.words = [];
        this.currentWordIndex = 0;
        this.practiceWords = [];
        this.correctAnswers = 0;
        this.totalAttempts = 0;
        this.isPlaying = false;
        
        this.initializeElements();
        this.bindEvents();
        this.loadWordsFromStorage();
        this.checkSpeechSynthesis();
    }

    initializeElements() {
        // Input elements
        this.newWordInput = document.getElementById('newWord');
        this.spellingInput = document.getElementById('spellingInput');
        
        // Buttons
        this.addWordBtn = document.getElementById('addWordBtn');
        this.startPracticeBtn = document.getElementById('startPracticeBtn');
        this.nextWordBtn = document.getElementById('nextWordBtn');
        this.playWordBtn = document.getElementById('playWordBtn');
        this.repeatWordBtn = document.getElementById('repeatWordBtn');
        this.checkSpellingBtn = document.getElementById('checkSpellingBtn');
        this.restartBtn = document.getElementById('restartBtn');
        
        // Display elements
        this.wordList = document.getElementById('wordList');
        this.practiceArea = document.getElementById('practiceArea');
        this.feedback = document.getElementById('feedback');
        this.progressFill = document.getElementById('progressFill');
        this.progressText = document.getElementById('progressText');
        this.resultsSection = document.getElementById('resultsSection');
        
        // Emoji elements
        this.wordPhoto = document.getElementById('wordPhoto');
        this.photoLoading = document.getElementById('photoLoading');
        
        // Clear button
        this.clearAllBtn = document.getElementById('clearAllBtn');
    }

    bindEvents() {
        this.addWordBtn.addEventListener('click', () => this.addWord());
        this.newWordInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addWord();
        });
        
        this.startPracticeBtn.addEventListener('click', () => this.startPractice());
        this.nextWordBtn.addEventListener('click', () => this.nextWord());
        this.playWordBtn.addEventListener('click', () => this.playCurrentWord());
        this.repeatWordBtn.addEventListener('click', () => this.playCurrentWord());
        this.checkSpellingBtn.addEventListener('click', () => this.checkSpelling());
        this.restartBtn.addEventListener('click', () => this.restartPractice());
        this.clearAllBtn.addEventListener('click', () => this.clearAllWords());
        
        this.spellingInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.checkSpelling();
            }
        });
    }

    checkSpeechSynthesis() {
        if (!('speechSynthesis' in window)) {
            alert('Sorry! Your browser doesn\'t support text-to-speech. Please try a modern browser like Chrome, Firefox, or Safari.');
        }
    }

    addWord() {
        const word = this.newWordInput.value.trim().toLowerCase();
        
        if (!word) {
            this.showMessage('Please enter a word!', 'error');
            return;
        }
        
        if (this.words.includes(word)) {
            this.showMessage('This word is already in your list!', 'error');
            return;
        }
        
        if (word.length > 50) {
            this.showMessage('Word is too long! Please keep it under 50 characters.', 'error');
            return;
        }
        
        this.words.push(word);
        this.newWordInput.value = '';
        this.updateWordList();
        this.saveWordsToStorage();
        this.showMessage(`Added "${word}" to your practice list!`, 'success');
    }

    removeWord(word) {
        this.words = this.words.filter(w => w !== word);
        this.updateWordList();
        this.saveWordsToStorage();
        this.showMessage(`Removed "${word}" from your list!`, 'success');
    }

    updateWordList() {
        this.wordList.innerHTML = '';
        
        if (this.words.length === 0) {
            this.wordList.innerHTML = '<li style="color: #718096; font-style: italic;">No words added yet. Add some words to start practicing!</li>';
            this.clearAllBtn.style.display = 'none';
            return;
        }
        
        this.words.forEach(word => {
            const li = document.createElement('li');
            li.className = 'word-item';
            li.innerHTML = `
                <span>${word}</span>
                <button class="delete-btn" onclick="app.removeWord('${word}')" title="Remove word">×</button>
            `;
            this.wordList.appendChild(li);
        });
        
        this.clearAllBtn.style.display = 'inline-block';
    }

    startPractice() {
        if (this.words.length === 0) {
            this.showMessage('Please add some words first!', 'error');
            return;
        }
        
        // Shuffle words for practice
        this.practiceWords = [...this.words].sort(() => Math.random() - 0.5);
        this.currentWordIndex = 0;
        this.correctAnswers = 0;
        this.totalAttempts = 0;
        
        this.practiceArea.style.display = 'block';
        this.resultsSection.style.display = 'none';
        this.startPracticeBtn.style.display = 'none';
        this.nextWordBtn.style.display = 'none';
        
        this.updateProgress();
        this.startCurrentWord();
    }

    startCurrentWord() {
        this.spellingInput.value = '';
        this.feedback.innerHTML = '';
        this.feedback.className = 'feedback';
        
        // Load emoji for current word
        this.loadWordEmoji();
        
        // Auto-play the word after a short delay, then focus input
        setTimeout(() => {
            this.playCurrentWord();
            // Focus the input after the word finishes playing
            setTimeout(() => {
                this.spellingInput.focus();
            }, 1000);
        }, 500);
    }

    playCurrentWord() {
        if (this.currentWordIndex >= this.practiceWords.length) return;
        
        const word = this.practiceWords[this.currentWordIndex];
        
        // Cancel any ongoing speech
        speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(word);
        utterance.rate = 0.7; // Slower for kids
        utterance.pitch = 1.1; // Slightly higher pitch
        utterance.volume = 1;
        
        // Try to use a child-friendly voice if available
        const voices = speechSynthesis.getVoices();
        const preferredVoice = voices.find(voice => 
            voice.name.includes('Female') || 
            voice.name.includes('Karen') || 
            voice.name.includes('Samantha')
        );
        
        if (preferredVoice) {
            utterance.voice = preferredVoice;
        }
        
        this.isPlaying = true;
        utterance.onend = () => {
            this.isPlaying = false;
            // Auto-focus the spelling input after word finishes
            setTimeout(() => {
                this.spellingInput.focus();
            }, 200);
        };
        
        speechSynthesis.speak(utterance);
    }

    checkSpelling() {
        if (this.currentWordIndex >= this.practiceWords.length) return;
        
        const userInput = this.spellingInput.value.trim().toLowerCase();
        const correctWord = this.practiceWords[this.currentWordIndex];
        
        if (!userInput) {
            this.showMessage('Please type something!', 'error');
            return;
        }
        
        this.totalAttempts++;
        
        if (userInput === correctWord) {
            this.correctAnswers++;
            this.feedback.innerHTML = `
                <div>🎉 Excellent! You spelled "${correctWord}" correctly!</div>
            `;
            this.feedback.className = 'feedback correct';
            
            // Move to next word after delay
            setTimeout(() => {
                this.nextWord();
            }, 2000);
            
        } else {
            this.feedback.innerHTML = `
                <div>❌ Not quite right. The correct spelling is: <strong>"${correctWord}"</strong></div>
                <div style="margin-top: 10px;">You wrote: "${userInput}"</div>
                <div style="margin-top: 10px;">🔊 Listen again and try to remember!</div>
            `;
            this.feedback.className = 'feedback incorrect';
            
            // Play the word again and refocus input
            setTimeout(() => {
                this.playCurrentWord();
            }, 1000);
            
            // Clear the input for retry
            this.spellingInput.value = '';
            this.spellingInput.focus();
        }
        
        this.updateProgress();
    }

    nextWord() {
        this.currentWordIndex++;
        
        if (this.currentWordIndex >= this.practiceWords.length) {
            this.showResults();
            return;
        }
        
        this.startCurrentWord();
        this.nextWordBtn.style.display = 'none';
    }

    updateProgress() {
        const progress = (this.currentWordIndex / this.practiceWords.length) * 100;
        this.progressFill.style.width = `${progress}%`;
        this.progressText.textContent = `Words practiced: ${this.currentWordIndex} / ${this.practiceWords.length}`;
    }

    showResults() {
        this.practiceArea.style.display = 'none';
        this.resultsSection.style.display = 'block';
        
        const percentage = Math.round((this.correctAnswers / this.totalAttempts) * 100);
        let encouragement = '';
        
        if (percentage >= 90) {
            encouragement = '🌟 Outstanding! You\'re a spelling superstar!';
        } else if (percentage >= 75) {
            encouragement = '🎯 Great job! Keep up the excellent work!';
        } else if (percentage >= 50) {
            encouragement = '👍 Good effort! Practice makes perfect!';
        } else {
            encouragement = '💪 Keep practicing! You\'re getting better!';
        }
        
        document.getElementById('resultsContent').innerHTML = `
            <div class="score-display">${this.correctAnswers} / ${this.totalAttempts} correct</div>
            <div class="score-display">${percentage}%</div>
            <div class="encouragement">${encouragement}</div>
        `;
    }

    restartPractice() {
        this.resultsSection.style.display = 'none';
        this.startPracticeBtn.style.display = 'inline-block';
        this.practiceArea.style.display = 'none';
        this.progressFill.style.width = '0%';
        this.progressText.textContent = 'Words practiced: 0 / 0';
        
        // Hide emoji elements
        this.wordPhoto.style.display = 'none';
        this.photoLoading.style.display = 'none';
    }

    showMessage(message, type) {
        // Create a temporary message element
        const messageEl = document.createElement('div');
        messageEl.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 10px;
            font-weight: 600;
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;
        
        if (type === 'success') {
            messageEl.style.background = '#c6f6d5';
            messageEl.style.color = '#22543d';
            messageEl.style.border = '2px solid #9ae6b4';
        } else {
            messageEl.style.background = '#fed7d7';
            messageEl.style.color = '#742a2a';
            messageEl.style.border = '2px solid #feb2b2';
        }
        
        messageEl.textContent = message;
        document.body.appendChild(messageEl);
        
        setTimeout(() => {
            messageEl.remove();
        }, 3000);
    }

    saveWordsToStorage() {
        localStorage.setItem('dictationWords', JSON.stringify(this.words));
    }

    loadWordsFromStorage() {
        const saved = localStorage.getItem('dictationWords');
        if (saved) {
            this.words = JSON.parse(saved);
            this.updateWordList();
        }
    }

    loadWordEmoji() {
        if (this.currentWordIndex >= this.practiceWords.length) return;
        
        const word = this.practiceWords[this.currentWordIndex];
        const emoji = this.getEmojiForWord(word);
        
        // Hide loading state
        this.photoLoading.style.display = 'none';
        
        if (emoji) {
            // Show emoji if it exists for this word
            const emojiImage = this.createEmojiImage(emoji);
            this.wordPhoto.src = emojiImage;
            this.wordPhoto.alt = `Emoji hint for the word`;
            this.wordPhoto.style.display = 'block';
        } else {
            // Hide the image container if no emoji exists
            this.wordPhoto.style.display = 'none';
        }
    }
    
    getEmojiForWord(word) {
        // Map common words to emojis - only return emoji if word has one
        const emojiMap = {
            'cat': '🐱', 'dog': '🐶', 'bird': '🐦', 'fish': '🐟', 'cow': '🐄',
            'pig': '🐷', 'mouse': '🐭', 'bear': '🐻', 'lion': '🦁', 'tiger': '🐯',
            'elephant': '🐘', 'monkey': '🐵', 'horse': '🐴', 'sheep': '🐑', 'rabbit': '🐰',
            'apple': '🍎', 'banana': '🍌', 'orange': '🍊', 'grape': '🍇',
            'strawberry': '🍓', 'watermelon': '🍉', 'pineapple': '🍍', 'mango': '🥭',
            'peach': '🍑', 'cherry': '🍒', 'lemon': '🍋', 'lime': '🍋', 'kiwi': '🥝', 'pear': '🍐',
            'carrot': '🥕', 'potato': '🥔', 'tomato': '🍅', 'onion': '🧅', 'pepper': '🌶️',
            'broccoli': '🥦', 'corn': '🌽', 'peas': '🟢',
            'car': '🚗', 'bus': '🚌', 'train': '🚂', 'plane': '✈️', 'boat': '⛵',
            'bike': '🚲', 'truck': '🚛', 'taxi': '🚕', 'ship': '🚢', 'helicopter': '🚁',
            'motorcycle': '🏍️', 'scooter': '🛴', 'rocket': '🚀', 'balloon': '🎈',
            'house': '🏠', 'tree': '🌳', 'flower': '🌸', 'sun': '☀️', 'moon': '🌙',
            'star': '⭐', 'cloud': '☁️', 'rain': '🌧️', 'snow': '❄️', 'wind': '💨',
            'mountain': '⛰️', 'river': '🏞️', 'ocean': '🌊',
            'book': '📚', 'pen': '✏️', 'pencil': '✏️', 'ball': '⚽', 'cake': '🎂',
            'pizza': '🍕', 'burger': '🍔', 'sandwich': '🥪', 'bread': '🍞', 'cheese': '🧀',
            'milk': '🥛', 'egg': '🥚', 'chicken': '🐔', 'cookie': '🍪',
            'heart': '❤️', 'smile': '😊', 'happy': '😄', 'sad': '😢',
            'red': '🔴', 'blue': '🔵', 'green': '🟢', 'yellow': '🟡', 'orange': '🟠',
            'purple': '🟣', 'pink': '🩷', 'brown': '🤎', 'black': '⚫', 'white': '⚪',
            'head': '👤', 'eye': '👁️', 'nose': '👃', 'mouth': '👄', 'ear': '👂',
            'hand': '✋', 'foot': '🦶', 'teeth': '🦷', 'hair': '💇',
            'phone': '📱', 'computer': '💻', 'television': '📺', 'clock': '🕐',
            'key': '🔑', 'door': '🚪', 'window': '🪟',
            'hot': '🔥', 'cold': '🧊', 'water': '💧', 'fire': '🔥', 'earth': '🌍'
        };
        
        return emojiMap[word.toLowerCase()] || null;
    }
    
    createEmojiImage(emoji) {
        // Create SVG with just the emoji, no text
        return `data:image/svg+xml,${encodeURIComponent(`
            <svg width="300" height="200" xmlns="http://www.w3.org/2000/svg">
                <rect width="300" height="200" fill="#f7fafc" stroke="#e2e8f0" stroke-width="2" rx="15"/>
                <text x="150" y="120" font-family="Arial, sans-serif" font-size="80" text-anchor="middle" fill="#4a5568">${emoji}</text>
            </svg>
        `)}`;
    }
    

    
    getPresetWords(category) {
        const presetLists = {
            animals: ['cat', 'dog', 'bird', 'fish', 'cow', 'pig', 'horse', 'sheep', 'lion', 'tiger', 'elephant', 'monkey', 'bear', 'mouse', 'rabbit'],
            food: ['pizza', 'burger', 'sandwich', 'soup', 'salad', 'pasta', 'rice', 'bread', 'cheese', 'milk', 'egg', 'meat', 'chicken', 'cake', 'cookie'],
            fruits: ['apple', 'banana', 'orange', 'grape', 'strawberry', 'watermelon', 'pineapple', 'mango', 'peach', 'cherry', 'lemon', 'lime', 'kiwi', 'pear', 'plum'],
            vegetables: ['carrot', 'potato', 'tomato', 'onion', 'pepper', 'broccoli', 'spinach', 'lettuce', 'cucumber', 'corn', 'peas', 'beans', 'celery', 'cabbage', 'radish'],
            objects: ['house', 'car', 'table', 'chair', 'book', 'pen', 'phone', 'computer', 'television', 'lamp', 'clock', 'mirror', 'window', 'door', 'key'],
            nature: ['tree', 'flower', 'grass', 'mountain', 'river', 'ocean', 'sun', 'moon', 'star', 'cloud', 'rain', 'snow', 'wind', 'rock', 'sand'],
            colors: ['red', 'blue', 'green', 'yellow', 'orange', 'purple', 'pink', 'brown', 'black', 'white', 'gray', 'gold', 'silver', 'violet', 'indigo'],
            body: ['head', 'eye', 'nose', 'mouth', 'ear', 'hand', 'foot', 'arm', 'leg', 'finger', 'toe', 'hair', 'teeth', 'knee', 'elbow'],
            transport: ['car', 'bus', 'train', 'plane', 'boat', 'bike', 'truck', 'taxi', 'ship', 'helicopter', 'motorcycle', 'subway', 'scooter', 'rocket', 'balloon'],
            school: ['book', 'pen', 'pencil', 'paper', 'desk', 'chair', 'teacher', 'student', 'classroom', 'homework', 'test', 'grade', 'learn', 'study', 'read']
        };
        
        return presetLists[category] || [];
    }
    
    loadPresetList(category) {
        const presetWords = this.getPresetWords(category);
        
        if (presetWords.length === 0) {
            this.showMessage('Category not found!', 'error');
            return;
        }
        
        // Add words that aren't already in the list
        let addedCount = 0;
        presetWords.forEach(word => {
            if (!this.words.includes(word)) {
                this.words.push(word);
                addedCount++;
            }
        });
        
        this.updateWordList();
        this.saveWordsToStorage();
        
        const categoryName = category.charAt(0).toUpperCase() + category.slice(1);
        if (addedCount > 0) {
            this.showMessage(`Added ${addedCount} ${categoryName} words to your list!`, 'success');
        } else {
            this.showMessage(`All ${categoryName} words are already in your list!`, 'success');
        }
    }
    
    clearAllWords() {
        if (this.words.length === 0) return;
        
        if (confirm('Are you sure you want to remove all words from your list?')) {
            this.words = [];
            this.updateWordList();
            this.saveWordsToStorage();
            this.showMessage('All words cleared!', 'success');
        }
    }
}

// Add CSS animation
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
`;
document.head.appendChild(style);

// Initialize the app when the page loads
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new DictationApp();
});

// Load voices when they become available
speechSynthesis.addEventListener('voiceschanged', () => {
    // Voices are now loaded
});
