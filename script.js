// State Management
let polls = JSON.parse(localStorage.getItem('polls')) || [];
let currentFilter = 'all';
let currentSort = 'newest';
let searchQuery = '';

// DOM Elements
const pollForm = document.getElementById('poll-form');
const optionsList = document.getElementById('options-list');
const addOptionBtn = document.getElementById('add-option');
const pollsContainer = document.getElementById('polls-container');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search');
const filterBtns = document.querySelectorAll('.filter-btn');
const sortBy = document.getElementById('sort-by');
const totalPollsEl = document.getElementById('total-polls');
const totalVotesEl = document.getElementById('total-votes');
const themeToggle = document.getElementById('theme-toggle');
const modal = document.getElementById('poll-modal');
const modalContent = document.getElementById('modal-content');
const closeModal = document.querySelector('.close-modal');
const toast = document.getElementById('toast');

// Sample polls with images
const samplePolls = [
    {
        id: 1,
        question: "Which programming language should I learn next?",
        image: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=600&h=400&fit=crop",
        options: [
            { text: "Python", votes: 45, image: "https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=100&h=100&fit=crop" },
            { text: "JavaScript", votes: 38, image: "https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?w=100&h=100&fit=crop" },
            { text: "Rust", votes: 22, image: "https://images.unsplash.com/photo-1515879218367-8466d910auj7?w=100&h=100&fit=crop" },
            { text: "Go", votes: 15, image: "https://images.unsplash.com/photo-1516116216624-53e697fedbea?w=100&h=100&fit=crop" }
        ],
        category: "technology",
        createdAt: Date.now() - 86400000,
        duration: 168,
        totalVotes: 120,
        voters: []
    },
    {
        id: 2,
        question: "Best vacation destination?",
        image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&h=400&fit=crop",
        options: [
            { text: "Bali, Indonesia", votes: 56, image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=100&h=100&fit=crop" },
            { text: "Paris, France", votes: 42, image: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=100&h=100&fit=crop" },
            { text: "Tokyo, Japan", votes: 38, image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=100&h=100&fit=crop" },
            { text: "New York, USA", votes: 28, image: "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=100&h=100&fit=crop" }
        ],
        category: "travel",
        createdAt: Date.now() - 172800000,
        duration: 0,
        totalVotes: 164,
        voters: []
    }
];

// Initialize
function init() {
    if (polls.length === 0) {
        polls = samplePolls;
        savePolls();
    }
    
    loadTheme();
    renderPolls();
    updateStats();
    setupEventListeners();
}

function setupEventListeners() {
    pollForm.addEventListener('submit', createPoll);
    addOptionBtn.addEventListener('click', addOption);
    searchInput.addEventListener('input', handleSearch);
    sortBy.addEventListener('change', handleSort);
    themeToggle.addEventListener('click', toggleTheme);
    closeModal.addEventListener('click', () => modal.classList.remove('active'));
    
    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            filterBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentFilter = e.target.dataset.filter;
            renderPolls();
        });
    });
}

// Create Poll
function createPoll(e) {
    e.preventDefault();
    
    const question = document.getElementById('question').value.trim();
    const pollImage = document.getElementById('poll-image').value.trim();
    const category = document.getElementById('category').value;
    const duration = parseInt(document.getElementById('duration').value);
    
    const optionFields = document.querySelectorAll('.option-field');
    const imageFields = document.querySelectorAll('.option-image-field');
    
    const options = [];
    optionFields.forEach((field, index) => {
        if (field.value.trim()) {
            options.push({
                text: field.value.trim(),
                votes: 0,
                image: imageFields[index].value.trim() || ''
            });
        }
    });
    
    if (options.length < 2) {
        showToast('Add at least 2 options!', 'error');
        return;
    }
    
    const poll = {
        id: Date.now(),
        question,
        image: pollImage,
        options,
        category,
        createdAt: Date.now(),
        duration,
        totalVotes: 0,
        voters: []
    };
    
    polls.unshift(poll);
    savePolls();
    renderPolls();
    updateStats();
    pollForm.reset();
    resetOptions();
    showToast('Poll created successfully! 🎉');
}

// Add Option
function addOption() {
    const optionCount = optionsList.children.length;
    if (optionCount >= 8) {
        showToast('Maximum 8 options allowed!', 'error');
        return;
    }
    
    const optionDiv = document.createElement('div');
    optionDiv.className = 'option-input';
    optionDiv.innerHTML = `
        <input type="text" placeholder="Option ${optionCount + 1}" class="option-field" required>
        <input type="text" placeholder="Image URL (optional)" class="option-image-field">
        <button type="button" class="remove-option">×</button>
    `;
    
    optionDiv.querySelector('.remove-option').addEventListener('click', function() {
        optionDiv.remove();
        updateRemoveButtons();
    });
    
    optionsList.appendChild(optionDiv);
    updateRemoveButtons();
}

function resetOptions() {
    optionsList.innerHTML = `
        <div class="option-input">
            <input type="text" placeholder="Option 1" class="option-field" required>
            <input type="text" placeholder="Image URL (optional)" class="option-image-field">
            <button type="button" class="remove-option" style="display:none;">×</button>
        </div>
        <div class="option-input">
            <input type="text" placeholder="Option 2" class="option-field" required>
            <input type="text" placeholder="Image URL (optional)" class="option-image-field">
            <button type="button" class="remove-option" style="display:none;">×</button>
        </div>
    `;
    updateRemoveButtons();
}

function updateRemoveButtons() {
    const removeBtns = document.querySelectorAll('.remove-option');
    removeBtns.forEach(btn => {
        btn.style.display = removeBtns.length > 2 ? 'flex' : 'none';
    });
}

// Vote
function vote(pollId, optionIndex) {
    const poll = polls.find(p => p.id === pollId);
    if (!poll) return;
    
    const voterId = getVoterId();
    
    if (poll.voters.includes(voterId)) {
        showToast('You already voted!', 'error');
        return;
    }
    
    poll.options[optionIndex].votes++;
    poll.totalVotes++;
    poll.voters.push(voterId);
    
    savePolls();
    renderPolls();
    updateStats();
    showToast('Vote recorded! ✅');
}

function getVoterId() {
    let voterId = localStorage.getItem('voterId');
    if (!voterId) {
        voterId = 'voter_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('voterId', voterId);
    }
    return voterId;
}

// Render Polls
function renderPolls() {
    let filteredPolls = [...polls];
    
    // Apply search
    if (searchQuery) {
        filteredPolls = filteredPolls.filter(p => 
            p.question.toLowerCase().includes(searchQuery) ||
            p.category.toLowerCase().includes(searchQuery) ||
            p.options.some(opt => opt.text.toLowerCase().includes(searchQuery))
        );
    }
    
    // Apply filter
    const now = Date.now();
    if (currentFilter === 'active') {
        filteredPolls = filteredPolls.filter(p => 
            p.duration === 0 || (now - p.createdAt) < p.duration * 3600000
        );
    } else if (currentFilter === 'ended') {
        filteredPolls = filteredPolls.filter(p => 
            p.duration !== 0 && (now - p.createdAt) >= p.duration * 3600000
        );
    }
    
    // Apply sort
    switch(currentSort) {
        case 'oldest':
            filteredPolls.sort((a, b) => a.createdAt - b.createdAt);
            break;
        case 'popular':
            filteredPolls.sort((a, b) => b.totalVotes - a.totalVotes);
            break;
        default: // newest
            filteredPolls.sort((a, b) => b.createdAt - a.createdAt);
    }
    
    if (filteredPolls.length === 0) {
        pollsContainer.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }
    
    emptyState.style.display = 'none';
    
    pollsContainer.innerHTML = filteredPolls.map(poll => {
        const isActive = poll.duration === 0 || 
            (Date.now() - poll.createdAt) < poll.duration * 3600000;
        const hasVoted = poll.voters.includes(getVoterId());
        
        return `
            <div class="poll-card">
                ${poll.image ? `<img src="${poll.image}" alt="${poll.question}" class="poll-image" onerror="this.style.display='none'">` : ''}
                <div class="poll-content">
                    <span class="poll-category">${getCategoryIcon(poll.category)} ${poll.category}</span>
                    <h3 class="poll-question">${poll.question}</h3>
                    <div class="poll-options">
                        ${poll.options.map((option, index) => {
                            const percentage = poll.totalVotes > 0 
                                ? Math.round((option.votes / poll.totalVotes) * 100) 
                                : 0;
                            
                            return `
                                <div class="poll-option">
                                    <div class="option-images">
                                        ${option.image ? `<img src="${option.image}" class="option-image ${hasVoted && option.votes > 0 ? 'selected' : ''}" 
                                             onerror="this.style.display='none'" onclick="vote(${poll.id}, ${index})">` : ''}
                                    </div>
                                    <div class="option-info">
                                        <span>${option.text}</span>
                                        <span>${percentage}% (${option.votes})</span>
                                    </div>
                                    <div class="progress-bar">
                                        <div class="progress-fill" style="width: ${percentage}%"></div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                    ${!hasVoted && isActive ? 
                        `<button class="vote-btn" onclick="showVoteModal(${poll.id})">
                            <i class="fas fa-vote-yea"></i> Vote Now
                        </button>` : 
                        `<button class="vote-btn" disabled>
                            ${hasVoted ? '✓ Already Voted' : 'Poll Ended'}
                        </button>`
                    }
                    <div class="poll-meta">
                        <span>${poll.totalVotes} votes</span>
                        <span class="poll-badge ${isActive ? 'badge-active' : 'badge-ended'}">
                            ${isActive ? '🟢 Active' : '🔴 Ended'}
                        </span>
                        <span>${formatTime(poll.createdAt)}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Show Vote Modal
function showVoteModal(pollId) {
    const poll = polls.find(p => p.id === pollId);
    if (!poll) return;
    
    modalContent.innerHTML = `
        <h2>${poll.question}</h2>
        <div style="display:grid;gap:15px;margin-top:20px;">
            ${poll.options.map((opt, index) => `
                <div class="poll-option" onclick="voteAndClose(${pollId}, ${index})" 
                     style="cursor:pointer;padding:15px;border:2px solid var(--border);border-radius:12px;transition:all 0.3s;"
                     onmouseover="this.style.borderColor='var(--primary)'" 
                     onmouseout="this.style.borderColor='var(--border)'">
                    <div style="display:flex;align-items:center;gap:15px;">
                        ${opt.image ? `<img src="${opt.image}" style="width:60px;height:60px;border-radius:10px;object-fit:cover;">` : ''}
                        <span style="font-size:16px;font-weight:500;">${opt.text}</span>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    
    modal.classList.add('active');
}

function voteAndClose(pollId, optionIndex) {
    vote(pollId, optionIndex);
    modal.classList.remove('active');
}

// Search & Sort
function handleSearch(e) {
    searchQuery = e.target.value.toLowerCase();
    renderPolls();
}

function handleSort(e) {
    currentSort = e.target.value;
    renderPolls();
}

// Update Stats
function updateStats() {
    totalPollsEl.textContent = polls.length;
    const totalVotes = polls.reduce((sum, poll) => sum + poll.totalVotes, 0);
    totalVotesEl.textContent = totalVotes;
}

// Theme
function toggleTheme() {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme');
    const newTheme = current === 'dark' ? '' : 'dark';
    html.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    const icon = themeToggle.querySelector('i');
    icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

function loadTheme() {
    const saved = localStorage.getItem('theme');
    if (saved) {
        document.documentElement.setAttribute('data-theme', saved);
        const icon = themeToggle.querySelector('i');
        icon.className = saved === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }
}

// Utilities
function savePolls() {
    localStorage.setItem('polls', JSON.stringify(polls));
}

function formatTime(timestamp) {
    const diff = Date.now() - timestamp;
    const hours = Math.floor(diff / 3600000);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(timestamp).toLocaleDateString();
}

function getCategoryIcon(category) {
    const icons = {
        technology: '💻',
        entertainment: '🎬',
        sports: '⚽',
        food: '🍔',
        travel: '✈️',
        other: '📌'
    };
    return icons[category] || '📌';
}

function showToast(message, type = 'success') {
    toast.textContent = message;
    toast.style.background = type === 'error' ? '#d63031' : '#00b894';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

// Initialize
init();