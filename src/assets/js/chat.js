
        document.addEventListener('DOMContentLoaded', function () {
            const sidebar = document.querySelector('.sidebar');
            const notificationsContainer = document.getElementById('message-notifications');
            const mainContent = document.querySelector('.main-content');
            const profilesContainer = document.querySelector('.profiles-container');
            const prevPageBtn = document.getElementById('prevPage');
            const nextPageBtn = document.getElementById('nextPage');
            const currentPageSpan = document.getElementById('currentPage');
            const ageSlider = document.getElementById('age-slider');
            const ageValue = document.getElementById('age-value');
            const chatWindows = document.getElementById('chatWindows');

            if (!sidebar || !notificationsContainer || !mainContent || !profilesContainer ||
                !prevPageBtn || !nextPageBtn || !currentPageSpan || !ageSlider || !ageValue || !chatWindows) {
                console.error('One or more required DOM elements are missing');
                return;
            }

            const profiles = [
                { name: 'Emma', age: 28, location: 'Paris', image: '' },
                { name: 'Sophie', age: 24, location: 'Lyon', image: '' },
                { name: 'Léa', age: 30, location: 'Marseille', image: '' },
                { name: 'Chloé', age: 26, location: 'Bordeaux', image: '' },
                { name: 'Manon', age: 29, location: 'Toulouse', image: '' },
                { name: 'Camille', age: 25, location: 'Nice', image: '' },
                { name: 'Julie', age: 27, location: 'Nantes', image: '' },
                { name: 'Sarah', age: 31, location: 'Strasbourg', image: '' },
                { name: 'Laura', age: 23, location: 'Lille', image: '' },
                { name: 'Océane', age: 28, location: 'Rennes', image: '' }
            ];

            let activeChats = {};
            let currentPage = 1;
            const profilesPerPage = 6;
            const totalProfiles = profiles.length;
            const totalPages = Math.ceil(totalProfiles / profilesPerPage);

            function updatePaginationButtons() {
                if (prevPageBtn && nextPageBtn && currentPageSpan) {
                    prevPageBtn.disabled = currentPage === 1;
                    nextPageBtn.disabled = currentPage === totalPages;
                    currentPageSpan.textContent = `Page ${currentPage}`;
                }
            }

            function displayProfilesForCurrentPage() {
                if (profilesContainer) {
                    const startIndex = (currentPage - 1) * profilesPerPage;
                    const endIndex = startIndex + profilesPerPage;
                    const profilesToShow = profiles.slice(startIndex, endIndex);
                    displayProfiles(profilesToShow);
                }
            }

            function displayProfiles(profiles) {
                if (profilesContainer) {
                    profilesContainer.innerHTML = '';

                    profiles.forEach(profile => {
                        const card = createProfileCard(profile);
                        if (card) {
                            profilesContainer.appendChild(card);
                        }
                    });

                    updatePaginationButtons();
                    attachChatButtonListeners();
                }
            }

            function attachChatButtonListeners() {
                document.querySelectorAll('.chat-button').forEach(button => {
                    button.addEventListener('click', function () {
                        const profileName = this.getAttribute('data-name');
                        const profilePic = this.getAttribute('data-pic');
                        if (profileName && profilePic) {
                            createChatWindow(profileName, null, profilePic);
                        }
                    });
                });
            }

            function createProfileCard(profile) {
                const card = document.createElement('div');
                card.className = 'profile-card';
                card.innerHTML = `
            <img src="${profile.image}" alt="Profile picture of ${profile.name}" class="profile-image">
            <div class="profile-info">
              <h3 class="profile-name"><span class="online-status"></span>${profile.name}, ${profile.age}</h3>
              <p class="profile-location">${profile.location}</p>
            </div>
            <div class="profile-actions">
              <button class="action-button"><i class="fas fa-heart"></i></button>
              <button class="action-button"><i class="fas fa-star"></i></button>
              <button class="action-button chat-button" data-name="${profile.name}" data-pic="${profile.image}"><i class="fas fa-envelope"></i></button>
            </div>
          `;
                return card;
            }

            if (prevPageBtn) {
                prevPageBtn.addEventListener('click', () => {
                    if (currentPage > 1) {
                        currentPage--;
                        displayProfilesForCurrentPage();
                    }
                });
            }

            if (nextPageBtn) {
                nextPageBtn.addEventListener('click', () => {
                    if (currentPage < totalPages) {
                        currentPage++;
                        displayProfilesForCurrentPage();
                    }
                });
            }

            if (profilesContainer) {
                displayProfilesForCurrentPage();
            }

            if (notificationsContainer) {
                displayMessageNotifications();
            }

            function addMessage(messagesContainer, message, type) {
                const messageElement = document.createElement('div');
                messageElement.className = `message ${type}`;
                messageElement.textContent = message;
                messagesContainer.appendChild(messageElement);
                messagesContainer.scrollTop = messagesContainer.scrollHeight;
            }

            function createChatWindow(sender, initialMessage, profilePic) {
                if (activeChats[sender]) {
                    const existingWindow = activeChats[sender];
                    existingWindow.style.display = 'flex';
                    existingWindow.classList.remove('minimized');
                    positionChatWindows();
                    return;
                }

                const chatWindow = document.createElement('div');
                chatWindow.className = 'chat-window';
                chatWindow.innerHTML = `
            <div class="chat-header">
              <div class="chat-header-left">
                <img src="${profilePic}" alt="${sender}" class="chat-profile-pic">
                <span >${sender}</span>
              </div>
              <div class="chat-controls">
                <button class="control-btn expand-btn"><i class="fas fa-expand"></i></button>
                <button class="control-btn minimize-btn"><i class="fas fa-minus"></i></button>
                <button class="control-btn close-btn"><i class="fas fa-times"></i></button>
              </div>
            </div>
            <div class="chat-messages"></div>
            <div class="chat-input">
              <button class="emoji-button"><i class="far fa-smile"></i></button>
              <input type="text" placeholder="Tapez votre message...">
              <button class="send-button"><i class="fas fa-paper-plane"></i></button>
            </div>
            <emoji-picker style="display: none;"></emoji-picker>
          `;

                chatWindows.appendChild(chatWindow);
                activeChats[sender] = chatWindow;

                const messagesContainer = chatWindow.querySelector('.chat-messages');
                if (initialMessage) {
                    addMessage(messagesContainer, initialMessage, 'received');
                }

                setupChatWindowListeners(chatWindow, sender);

                const chatOpenedEvent = new CustomEvent('chatOpened', { detail: { sender, chatWindow } });
                document.dispatchEvent(chatOpenedEvent);

                positionChatWindows();
            }

            function setupChatWindowListeners(chatWindow, sender) {
                const minimizeBtn = chatWindow.querySelector('.minimize-btn');
                const closeBtn = chatWindow.querySelector('.close-btn');
                const expandBtn = chatWindow.querySelector('.expand-btn');
                const input = chatWindow.querySelector('input');
                const sendBtn = chatWindow.querySelector('.send-button');
                const emojiButton = chatWindow.querySelector('.emoji-button');
                const emojiPicker = chatWindow.querySelector('emoji-picker');

                minimizeBtn.addEventListener('click', () => {
                    chatWindow.classList.toggle('minimized');
                });

                closeBtn.addEventListener('click', () => {
                    chatWindows.removeChild(chatWindow);
                    delete activeChats[sender];
                    positionChatWindows();
                });

                expandBtn.addEventListener('click', () => {
                    chatWindow.classList.toggle('expanded');
                    if (chatWindow.classList.contains('expanded')) {
                        expandBtn.innerHTML = '<i class="fas fa-compress"></i>';
                        document.body.style.overflow = 'hidden';
                    } else {
                        expandBtn.innerHTML = '<i class="fas fa-expand"></i>';
                        document.body.style.overflow = '';
                    }
                    positionChatWindows();
                });

                emojiButton.addEventListener('click', () => {
                    emojiPicker.style.display = emojiPicker.style.display === 'none' ? 'block' : 'none';
                });

                emojiPicker.addEventListener('emoji-click', event => {
                    input.value += event.detail.unicode;
                    emojiPicker.style.display = 'none';
                });

                function sendMessage() {
                    const message = input.value.trim();
                    if (message) {
                        const messagesContainer = chatWindow.querySelector('.chat-messages');
                        addMessage(messagesContainer, message, 'sent');
                        input.value = '';
                    }
                }

                sendBtn.addEventListener('click', sendMessage);
                input.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') {
                        sendMessage();
                    }
                });
            }

            function positionChatWindows() {
                const openChats = Object.values(activeChats);
                const chatWidth = 300;
                const spacing = 10;
                const maxChatsPerRow = Math.floor((window.innerWidth - 20) / (chatWidth + spacing));

                openChats.forEach((chat, index) => {
                    if (!chat.classList.contains('expanded')) {
                        const row = Math.floor(index / maxChatsPerRow);
                        const col = index % maxChatsPerRow;
                        chat.style.right = `${(chatWidth + spacing) * col + 20}px`;
                        chat.style.bottom = `${row * 50}px`;
                    } else {
                        chat.style.right = '0';
                        chat.style.bottom = '0';
                    }
                });
            }

            document.addEventListener('chatOpened', function (event) {
                const { sender } = event.detail;
                const notificationElement = document.querySelector(`.message-notification[data-sender="${sender}"]`);
                if (notificationElement) {
                    notificationElement.classList.add('active');
                }
            });

            window.addEventListener('resize', positionChatWindows);

            function displayMessageNotifications() {
                if (!notificationsContainer) {
                    console.error('Notifications container is missing');
                    return;
                }

                const notifications = [
                    { sender: 'Celeste5658', message: 'Salut ! Comment ça va ?', image: '/profiles/celeste5658.jpg' },
                    { sender: 'Andrea2882', message: 'J\'ai adoré notre discussion...', image: '/profiles/andre2882.jpg' },
                    { sender: 'Nathalie2401', message: 'On se voit demain ?', image: '/profiles/nathalie2401.jpg' },
                ];

                notificationsContainer.innerHTML = '';

                notifications.forEach(notification => {
                    const notificationElement = document.createElement('div');
                    notificationElement.className = 'message-notification';
                    notificationElement.setAttribute('data-sender', notification.sender);
                    notificationElement.innerHTML = `
              <img src="${notification.image}" alt="${notification.sender}">
              <div class="message-preview">
                <div class="sender-name" style="color: black;">${notification.sender}</div>
                <div class="message-snippet">${notification.message}</div>
              </div>
            `;
                    notificationElement.addEventListener('click', () => createChatWindow(notification.sender, notification.message, notification.image));
                    notificationsContainer.appendChild(notificationElement);
                });
            }

            displayProfilesForCurrentPage();
            displayMessageNotifications();

            const coinsDisplay = document.querySelector('.coins');
            coinsDisplay.addEventListener('click', () => {
                coinsDisplay.style.animation = 'coinPulse 0.5s ease-out';
                setTimeout(() => {
                    coinsDisplay.style.animation = '';
                }, 500);
            });

            const buyButton = document.querySelector('.buy-button');
            buyButton.addEventListener('click', () => {
                const currentCoins = parseInt(coinsDisplay.textContent) || 0;
                const newCoins = currentCoins + 100;
                coinsDisplay.textContent = `${newCoins} Coins`;
                coinsDisplay.style.animation = 'coinPulse 0.5s ease-out';
                setTimeout(() => {
                    coinsDisplay.style.animation = '';
                }, 500);
            });

            const style = document.createElement('style');
            style.textContent = `
          @keyframes coinPulse {
            0% { transform: scale(1); }
            50% { transform: scale(1.2); }
            100% { transform: scale(1); }
          }
        `;
            document.head.appendChild(style);

            const sidebarToggle = document.getElementById('sidebarToggle');
            sidebarToggle.addEventListener('click', () => {
                sidebar.classList.toggle('active');
            });

            document.addEventListener('click', (event) => {
                if (!sidebar.contains(event.target) && !sidebarToggle.contains(event.target)) {
                    sidebar.classList.remove('active');
                }
            });

            const genderButtons = document.querySelectorAll('.gender-btn');

            genderButtons.forEach(button => {
                button.addEventListener('click', function () {
                    genderButtons.forEach(btn => btn.classList.remove('active'));
                    this.classList.add('active');
                });
            });

            ageSlider.addEventListener('input', function () {
                ageValue.textContent = `18 - ${this.value}`;
            });
        });