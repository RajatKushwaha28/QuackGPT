// Elements
const form = document.getElementById("chatForm");
const chatWindow = document.getElementById("chat-window");
const chatList = document.getElementById("chat-list");
const newChatBtn = document.getElementById("new-chat-btn");

// Track current chat in memory
let currentChatHistory = [];

// --- Functions ---

// Add a message to chat window and current history
function addMessage(text, sender) {
    const msgDiv = document.createElement("div");
    msgDiv.classList.add("message");
    msgDiv.classList.add(sender === "user" ? "user-message" : "bot-message");
    msgDiv.innerText = text;
    chatWindow.appendChild(msgDiv);
    chatWindow.scrollTop = chatWindow.scrollHeight;

    // Add to current chat history
    currentChatHistory.push({ sender, text });
}

// Load a specific chat in main chat window
function loadChat(messages) {
    chatWindow.innerHTML = "";
    currentChatHistory = []; // reset current chat
    messages.forEach(msg => addMessage(msg.text, msg.sender));
}

// Load all previous chats in sidebar
async function loadChats() {
    try {
        const response = await fetch("http://127.0.0.1:8000/history");
        const data = await response.json();

        // Group messages into chat blocks (each block ends with bot message)
        let chatBlocks = [];
        let block = [];
        data.forEach(msg => {
            block.push(msg);
            if (msg.sender === "bot") {
                chatBlocks.push(block);
                block = [];
            }
        });

        chatList.innerHTML = "";
        chatBlocks.forEach((block, index) => {
            const li = document.createElement("li");
            li.innerText = block[0].text.slice(0, 30) + "..."; // first message preview
            li.onclick = () => {
                loadChat(block);
                highlightSelected(li);
            };
            chatList.appendChild(li);
        });
    } catch (err) {
        console.error("Error loading chats:", err);
    }
}

// Highlight selected sidebar chat
function highlightSelected(selectedLi) {
    document.querySelectorAll("#chat-list li").forEach(li => li.classList.remove("selected"));
    selectedLi.classList.add("selected");
}

// --- Event Listeners ---

// New Chat button
newChatBtn.addEventListener("click", () => {
    chatWindow.innerHTML = "";
    currentChatHistory = [];
    document.querySelectorAll("#chat-list li").forEach(li => li.classList.remove("selected"));
});

// Form submission
form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const question = document.getElementById("question").value;
    const file = document.getElementById("file").files[0];

    if (!question && !file) return;

    addMessage(question, "user");
    document.getElementById("question").value = "";

    // Loader
    const loader = document.createElement("div");
    loader.classList.add("bot-message");
    loader.id = "loader";
    loader.innerText = "Typing...";
    chatWindow.appendChild(loader);
    chatWindow.scrollTop = chatWindow.scrollHeight;

    const formData = new FormData();
    formData.append("question", question);
    formData.append("history", JSON.stringify(currentChatHistory));
    if (file) formData.append("file", file);

    try {
        const response = await fetch("http://127.0.0.1:8000/ask", {
            method: "POST",
            body: formData
        });
        const data = await response.json();
        loader.remove();
        addMessage(data.answer, "bot");
        loadChats(); // refresh sidebar
    } catch (err) {
        loader.remove();
        addMessage("Error connecting to server.", "bot");
    }
});

// Load previous chats on page load
window.onload = loadChats;
