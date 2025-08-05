const backendUrl = 'https://scc-backend-ev2n.onrender.com';

document.addEventListener('DOMContentLoaded', () => {
    const chatPopup = document.getElementById('chatPopup');
    const openChatBtn = document.getElementById('openChatBtn');
    const closeChatBtn = document.getElementById('closeChatBtn');
    const chatMessages = document.getElementById('chatMessages');
    const chatInput = document.getElementById('chatInput');
    const sendChatBtn = document.getElementById('sendChatBtn');

    let connection = null; // SignalR connection object
    let currentUsername = "Guest"; // Default username, will try to get from token/backend

    // --- Chat UI Toggle ---
    openChatBtn.addEventListener('click', () => {
        chatPopup.style.display = 'flex'; // Show the chat popup
        chatMessages.scrollTop = chatMessages.scrollHeight; // Scroll to bottom
    });

    closeChatBtn.addEventListener('click', () => {
        chatPopup.style.display = 'none'; // Hide the chat popup
    });

    // --- SignalR Connection Setup ---
    async function startSignalRConnection() {
        const token = localStorage.getItem('token'); // Get the JWT token

        if (!token) {
            displayMessage('System', 'Please log in to use the chat feature.', 'system');
            return;
        }

        // Build the SignalR connection, passing the JWT token as an access token
        connection = new signalR.HubConnectionBuilder()
            .withUrl(`${BACKEND_URL}/chatHub`, {
                accessTokenFactory: () => token // Provide the token for authentication
            })
            .withAutomaticReconnect() // Enable automatic reconnection
            .build();

        // --- SignalR Client-side Event Handlers ---

        // Handler for receiving new messages
        connection.on("ReceiveMessage", (user, message, timestamp) => {
            appendMessage(user, message, timestamp);
        });

        // Handler for receiving chat history
        connection.on("ReceiveChatHistory", (history) => {
            chatMessages.innerHTML = ''; // Clear existing messages
            history.forEach(msg => {
                appendMessage(msg.username, msg.message, msg.timestamp);
            });
            chatMessages.scrollTop = chatMessages.scrollHeight; // Scroll to bottom
        });

        // Handler for connection start
        connection.onclose(async (error) => {
            displayMessage('System', 'Disconnected from chat. Attempting to reconnect...', 'system');
            console.error('SignalR connection closed:', error);
            // Automatic reconnect is enabled, so no manual reconnect logic here
        });

        // --- Start the connection ---
        try {
            await connection.start();
            displayMessage('System', 'Connected to global chat!', 'system');
            console.log("SignalR Connected.");

            // After successful connection, request chat history
            // The backend will send the history via "ReceiveChatHistory"
            // We don't need a specific 'LoadHistory' method on the client,
            // the Hub can send it upon successful connection.

            // Get current username from the backend or token after connection
            // For simplicity, we'll assume the backend sends it or we decode here.
            // In a real app, you might have a dedicated endpoint to get user info.
            // For this example, we'll rely on the backend to send it with messages.
            // Or you could parse the token:
            // const payload = JSON.parse(atob(token.split('.')[1]));
            // currentUsername = payload.username || "User"; // Assuming 'username' claim exists
            // This will be set by the Hub when it sends messages.

        } catch (err) {
            displayMessage('System', 'Could not connect to chat. Please try again later.', 'error');
            console.error("SignalR Connection Error: ", err);
        }
    }

    // --- Message Sending Logic ---
    sendChatBtn.addEventListener('click', async () => {
        const message = chatInput.value.trim();
        if (message && connection.state === signalR.HubConnectionState.Connected) {
            try {
                // Call the "SendMessage" method on the ChatHub
                await connection.invoke("SendMessage", message);
                chatInput.value = ''; // Clear input field
                chatMessages.scrollTop = chatMessages.scrollHeight; // Scroll to bottom
            } catch (err) {
                console.error("Error sending message:", err);
                displayMessage('System', 'Failed to send message.', 'error');
            }
        } else if (connection.state !== signalR.HubConnectionState.Connected) {
            displayMessage('System', 'Not connected to chat. Please wait or refresh.', 'error');
        }
    });

    // Allow sending message with Enter key
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendChatBtn.click();
        }
    });

    // --- Message Display Helper ---
    function appendMessage(user, message, timestamp) {
        const messageElement = document.createElement('div');
        messageElement.classList.add('chat-message');

        // Determine if it's our own message (for styling)
        // This assumes the 'user' parameter from the backend matches the current user's username.
        // You would need to get the current logged-in user's username from the JWT token.
        // For simplicity, we'll just check if the username matches what we expect.
        // A more robust solution would involve passing the current user's ID to the client.
        const storedUsername = localStorage.getItem('username'); // Assuming you store username in local storage
        if (user === storedUsername) { // If the message sender is the current user
             messageElement.classList.add('self');
        } else {
             messageElement.classList.add('other');
        }


        const time = new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        messageElement.innerHTML = `
            <div class="username">${user}</div>
            <div class="message-text">${message}</div>
            <div class="timestamp">${time}</div>
        `;
        chatMessages.appendChild(messageElement);
        chatMessages.scrollTop = chatMessages.scrollHeight; // Keep scrolled to bottom
    }

    // Helper for system/error messages
    function displayMessage(user, message, type) {
        const messageElement = document.createElement('p');
        messageElement.style.textAlign = 'center';
        messageElement.style.fontSize = '0.8em';
        messageElement.style.marginTop = '5px';
        messageElement.style.fontStyle = 'italic';
        if (type === 'error') {
            messageElement.style.color = '#dc3545';
        } else {
            messageElement.style.color = '#888';
        }
        messageElement.textContent = `${user}: ${message}`;
        chatMessages.appendChild(messageElement);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    // Start SignalR connection when the dashboard loads
    startSignalRConnection();
});
