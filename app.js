// Dental AI Chatbot Frontend Application
class DentalAIChatbot {
    constructor() {
        this.currentMode = 'symptoms';
        this.conversationHistory = [];
        this.isProcessing = false;
        
        this.initializeElements();
        this.bindEvents();
        this.setupModeSwitching();
    }

    initializeElements() {
        // Core elements
        this.chatMessages = document.getElementById('chat-messages');
        this.chatInput = document.getElementById('chat-input');
        this.sendBtn = document.getElementById('send-btn');
        this.loadingOverlay = document.getElementById('loading-overlay');
        this.chatTitle = document.getElementById('chat-title');
        this.chatSubtitle = document.getElementById('chat-subtitle');
        
        // Mode buttons
        this.modeBtns = document.querySelectorAll('.mode-btn');
        
        // Quick action buttons
        this.actionBtns = document.querySelectorAll('.action-btn');
    }

    bindEvents() {
        // Send message events
        this.sendBtn.addEventListener('click', () => this.sendMessage());
        this.chatInput.addEventListener('keydown', (e) => this.handleKeyPress(e));
        
        // Quick action buttons
        this.actionBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const symptom = btn.dataset.symptom;
                this.chatInput.value = `I'm experiencing ${symptom}. Can you help me understand what might be happening?`;
                this.sendMessage();
            });
        });
    }

    setupModeSwitching() {
        this.modeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const mode = btn.dataset.mode;
                this.switchMode(mode);
            });
        });
    }

    switchMode(mode) {
        // Update active button
        this.modeBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });

        this.currentMode = mode;
        this.conversationHistory = []; // Clear conversation when switching modes

        // Update UI based on mode
        if (mode === 'symptoms') {
            this.chatTitle.textContent = 'Patient Symptom Assessment';
            this.chatSubtitle.textContent = 'Describe your symptoms and get guidance until your appointment';
            this.showWelcomeMessage('symptoms');
        } else {
            this.chatTitle.textContent = 'Dental Student Education';
            this.chatSubtitle.textContent = 'Ask questions about dental concepts, procedures, and case studies';
            this.showWelcomeMessage('education');
        }

        // Clear chat messages
        this.chatMessages.innerHTML = '';
        this.addMessage('bot', this.getWelcomeMessage(mode));
    }

    getWelcomeMessage(mode) {
        if (mode === 'symptoms') {
            return {
                text: [
                    "Hello! I'm your Dental AI Assistant. I'm here to help you understand your symptoms and provide guidance until you can see a dentist.",
                    "<strong>Please note:</strong> I cannot provide diagnoses, but I can help you understand what might be happening and when to seek immediate care.",
                    "What symptoms are you experiencing today?"
                ],
                timestamp: 'Just now'
            };
        } else {
            return {
                text: [
                    "Hello! I'm your Dental Education AI Assistant. I'm here to help you with your dental studies.",
                    "I can help explain dental concepts, procedures, terminology, anatomy, and help with case studies.",
                    "<strong>Remember:</strong> This is for educational purposes. Always consult your professors and textbooks for comprehensive learning.",
                    "What would you like to learn about today?"
                ],
                timestamp: 'Just now'
            };
        }
    }

    showWelcomeMessage(mode) {
        const welcomeMsg = this.getWelcomeMessage(mode);
        this.addMessage('bot', welcomeMsg);
    }

    handleKeyPress(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            this.sendMessage();
        }
    }

    async sendMessage() {
        const message = this.chatInput.value.trim();
        if (!message || this.isProcessing) return;

        // Add user message to chat
        this.addMessage('user', { text: [message], timestamp: this.getCurrentTime() });
        
        // Clear input and disable send button
        this.chatInput.value = '';
        this.sendBtn.disabled = true;
        this.isProcessing = true;

        // Show loading overlay
        this.showLoading(true);

        try {
            // Send message to API
            const response = await this.sendToAPI(message);
            
            if (response.error) {
                this.addMessage('bot', { 
                    text: [`I'm sorry, but I encountered an error: ${response.error}`], 
                    timestamp: this.getCurrentTime() 
                });
            } else {
                // Add bot response
                this.addMessage('bot', { 
                    text: [response.response], 
                    timestamp: this.getCurrentTime() 
                });

                // Store conversation
                this.conversationHistory.push({
                    role: 'user',
                    content: message
                });
                this.conversationHistory.push({
                    role: 'assistant',
                    content: response.response
                });
            }
        } catch (error) {
            console.error('Error sending message:', error);
            this.addMessage('bot', { 
                text: ["I'm sorry, but I'm having trouble processing your request right now. Please try again in a moment."], 
                timestamp: this.getCurrentTime() 
            });
        } finally {
            this.showLoading(false);
            this.sendBtn.disabled = false;
            this.isProcessing = false;
        }
    }

    async sendToAPI(message) {
        const endpoint = this.currentMode === 'symptoms' ? '/api/chat/symptoms' : '/api/chat/education';
        
        const requestBody = {
            message: message,
            context: this.conversationHistory.map(msg => `${msg.role}: ${msg.content}`).join('\n'),
            topic: this.currentMode === 'education' ? this.getCurrentTopic() : ''
        };

        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    }

    getCurrentTopic() {
        // Extract topic from conversation history for educational mode
        const lastUserMessage = this.conversationHistory
            .filter(msg => msg.role === 'user')
            .pop();
        
        if (lastUserMessage) {
            // Simple topic extraction - could be enhanced with NLP
            const words = lastUserMessage.content.toLowerCase().split(' ');
            const dentalTerms = ['cavity', 'root canal', 'crown', 'implant', 'anatomy', 'physiology', 'procedure'];
            const topic = words.find(word => dentalTerms.includes(word));
            return topic || 'general dental education';
        }
        
        return 'general dental education';
    }

    addMessage(sender, messageData) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;
        
        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        
        if (sender === 'bot') {
            avatar.innerHTML = '<i class="fas fa-robot"></i>';
        } else {
            avatar.innerHTML = '<i class="fas fa-user"></i>';
        }
        
        const content = document.createElement('div');
        content.className = 'message-content';
        
        const textDiv = document.createElement('div');
        textDiv.className = 'message-text';
        
        // Handle multiple text paragraphs
        messageData.text.forEach(text => {
            const p = document.createElement('p');
            p.innerHTML = text;
            textDiv.appendChild(p);
        });
        
        const timestamp = document.createElement('div');
        timestamp.className = 'message-timestamp';
        timestamp.textContent = messageData.timestamp;
        
        content.appendChild(textDiv);
        content.appendChild(timestamp);
        
        messageDiv.appendChild(avatar);
        messageDiv.appendChild(content);
        
        this.chatMessages.appendChild(messageDiv);
        
        // Scroll to bottom
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }

    showLoading(show) {
        if (show) {
            this.loadingOverlay.classList.add('show');
        } else {
            this.loadingOverlay.classList.remove('show');
        }
    }

    getCurrentTime() {
        const now = new Date();
        const hours = now.getHours();
        const minutes = now.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const formattedHours = hours % 12 || 12;
        const formattedMinutes = minutes.toString().padStart(2, '0');
        return `${formattedHours}:${formattedMinutes} ${ampm}`;
    }

    // Utility method to add emergency warning
    addEmergencyWarning(symptoms) {
        const emergencyKeywords = ['severe', 'unbearable', 'swelling', 'bleeding', 'difficulty breathing', 'trauma'];
        const hasEmergency = emergencyKeywords.some(keyword => 
            symptoms.toLowerCase().includes(keyword)
        );
        
        if (hasEmergency) {
            this.addMessage('bot', {
                text: [
                    "<strong>⚠️ EMERGENCY WARNING ⚠️</strong>",
                    "Based on your symptoms, you may need immediate medical attention. Please:",
                    "• Call emergency services if symptoms are severe",
                    "• Contact your dentist immediately",
                    "• Go to an emergency room if necessary",
                    "This AI cannot provide emergency medical care."
                ],
                timestamp: this.getCurrentTime()
            });
        }
    }
}

// Initialize the chatbot when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new DentalAIChatbot();
    
    // Add some helpful console information
    console.log('🦷 Dental AI Chatbot initialized!');
    console.log('📚 Features: Symptom Assessment & Educational Support');
    console.log('⚠️  Remember: This is for informational purposes only');
});

// Add some additional utility functions
window.DentalAIUtils = {
    // Function to validate symptoms input
    validateSymptoms: (text) => {
        if (!text || text.trim().length < 10) {
            return 'Please provide more detailed information about your symptoms.';
        }
        return null;
    },
    
    // Function to sanitize user input
    sanitizeInput: (text) => {
        return text.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    },
    
    // Function to detect potential emergency keywords
    detectEmergency: (text) => {
        const emergencyPatterns = [
            /severe\s+pain/i,
            /unbearable\s+pain/i,
            /difficulty\s+breathing/i,
            /facial\s+swelling/i,
            /uncontrolled\s+bleeding/i,
            /trauma\s+to\s+(teeth|jaw|face)/i
        ];
        
        return emergencyPatterns.some(pattern => pattern.test(text));
    }
};
