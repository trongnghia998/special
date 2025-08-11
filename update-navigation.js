const fs = require('fs');
const path = require('path');

// List of pages to update navigation
const pages = [
    { name: 'messages', currentPage: 'messages' },
    { name: 'maps', currentPage: 'maps' },
    { name: 'settings', currentPage: 'settings' },
    { name: 'profile', currentPage: 'profile' },
    { name: 'friend-profile', currentPage: 'profile' },
    { name: 'calls', currentPage: 'calls' }
];

// Standard navigation template
const getNavigationTemplate = (currentPage) => `                <nav id="main-nav" class="flex flex-col space-y-2">
                    <a href="/pages/home.html" data-page="home" class="nav-link flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-colors ${currentPage === 'home' ? 'text-white bg-gray-500/20' : 'hover:bg-gray-800/50'}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                        <span>Trang chủ</span>
                    </a>
                    <a href="/pages/discovery.html" data-page="discovery" class="nav-link flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-colors ${currentPage === 'discovery' ? 'text-white bg-gray-500/20' : 'hover:bg-gray-800/50'}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                        <span>Khám phá</span>
                    </a>
                    <a href="/pages/messages.html" data-page="messages" class="nav-link flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-colors ${currentPage === 'messages' ? 'text-white bg-gray-500/20' : 'hover:bg-gray-800/50'}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                        <span>Tin nhắn</span>
                    </a>
                    <a href="/pages/maps.html" data-page="maps" class="nav-link flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-colors ${currentPage === 'maps' ? 'text-white bg-gray-500/20' : 'hover:bg-gray-800/50'}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                        <span>Bản đồ</span>
                    </a>
                    <a href="/pages/calls.html" data-page="calls" class="nav-link flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-colors ${currentPage === 'calls' ? 'text-white bg-gray-500/20' : 'hover:bg-gray-800/50'}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                        <span>Cuộc gọi</span>
                    </a>
                     <a href="/pages/settings.html" data-page="settings" class="nav-link flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-colors ${currentPage === 'settings' ? 'text-white bg-gray-500/20' : 'hover:bg-gray-800/50'}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                        <span>Cài đặt</span>
                    </a>
                    <a href="/pages/profile.html" data-page="profile" class="nav-link flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-colors ${currentPage === 'profile' ? 'text-white bg-gray-500/20' : 'hover:bg-gray-800/50'}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                        <span>Hồ sơ</span>
                    </a>
                </nav>`;

// User dropdown template
const getUserDropdownTemplate = () => `                <div class="relative">
                    <div class="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-800/50 transition-colors cursor-pointer" onclick="toggleUserMenu()">
                        <div class="relative">
                            <img src="https://placehold.co/48x48/4F46E5/FFFFFF?text=A" alt="User Avatar" class="w-12 h-12 rounded-full border-2 border-indigo-500"/>
                            <div class="absolute -bottom-1 -right-1 bg-blue-600 text-white p-1 rounded-full">
                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M6 9l6 6 6-6"/>
                                </svg>
                            </div>
                        </div>
                        <div>
                            <h3 class="font-bold text-lg text-white">Alex Starr</h3>
                            <p class="text-sm text-gray-400">@alexstarr</p>
                        </div>
                    </div>
                    
                    <!-- User Menu Dropdown -->
                    <div id="userMenu" class="absolute top-full left-0 right-0 mt-2 bg-gray-800/90 backdrop-blur-md rounded-lg border border-gray-700/50 shadow-xl z-50 hidden">
                        <div class="p-2 space-y-1">
                            <a href="/pages/profile.html" class="flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700/50 rounded-lg transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
                                    <circle cx="12" cy="7" r="4"/>
                                </svg>
                                Hồ sơ của tôi
                            </a>
                            <a href="/pages/avatar-manager.html" class="flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700/50 rounded-lg transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                    <polyline points="17,8 12,3 7,8"></polyline>
                                    <line x1="12" y1="3" x2="12" y2="15"></line>
                                </svg>
                                Quản lý Avatar
                            </a>
                            <a href="/pages/settings.html" class="flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700/50 rounded-lg transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <circle cx="12" cy="12" r="3"/>
                                    <path d="M12 1v6m0 6v6m11-7h-6m-6 0H1m16.24-3.76l-4.24 4.24M6 6l4.24 4.24m8.52 2.52l-4.24-4.24M6 18l4.24-4.24"/>
                                </svg>
                                Cài đặt
                            </a>
                            <hr class="border-gray-700/50 my-1">
                            <button onclick="handleLogout()" class="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-400 hover:bg-red-900/20 rounded-lg transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                                    <polyline points="16,17 21,12 16,7"/>
                                    <path d="M21 12H9"/>
                                </svg>
                                Đăng xuất
                            </button>
                        </div>
                    </div>
                </div>`;

// User menu JavaScript template
const getUserMenuJSTemplate = () => `
// User menu functionality
function initUserMenu() {
    // Add event listeners for user menu
    window.toggleUserMenu = function() {
        const userMenu = document.getElementById('userMenu');
        if (userMenu) {
            userMenu.classList.toggle('hidden');
        }
    };
    
    // Close user menu when clicking outside
    document.addEventListener('click', function(event) {
        const userMenu = document.getElementById('userMenu');
        const userMenuTrigger = event.target.closest('[onclick="toggleUserMenu()"]');
        
        if (userMenu && !userMenu.contains(event.target) && !userMenuTrigger) {
            userMenu.classList.add('hidden');
        }
    });
    
    // Handle logout
    window.handleLogout = function() {
        localStorage.removeItem('token');
        window.location.href = '/pages/login.html';
    };
}`;

async function updateNavigationForAllPages() {
    console.log('🔄 Updating navigation for all pages...');
    console.log('═'.repeat(60));

    for (const page of pages) {
        const htmlFilePath = path.join(__dirname, 'pages', `${page.name}.html`);
        const jsFilePath = path.join(__dirname, 'assets', 'js', `${page.name}.js`);

        try {
            // Update HTML file
            if (fs.existsSync(htmlFilePath)) {
                let htmlContent = fs.readFileSync(htmlFilePath, 'utf8');
                
                // Replace old user avatar section with dropdown
                const oldUserPattern = /<a href="[^"]*" class="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-800\/50 transition-colors">\s*<img[^>]*>\s*<div>\s*<h3[^>]*>Alex Starr<\/h3>\s*<p[^>]*>@alexstarr<\/p>\s*<\/div>\s*<\/a>/gs;
                
                if (htmlContent.match(oldUserPattern)) {
                    htmlContent = htmlContent.replace(oldUserPattern, getUserDropdownTemplate());
                    console.log(`✅ Updated user section in ${page.name}.html`);
                }
                
                // Replace navigation links
                const oldNavPattern = /<nav id="main-nav"[^>]*>[\s\S]*?<\/nav>/g;
                if (htmlContent.match(oldNavPattern)) {
                    htmlContent = htmlContent.replace(oldNavPattern, getNavigationTemplate(page.currentPage));
                    console.log(`✅ Updated navigation in ${page.name}.html`);
                }
                
                fs.writeFileSync(htmlFilePath, htmlContent);
            }
            
            // Update JS file
            if (fs.existsSync(jsFilePath)) {
                let jsContent = fs.readFileSync(jsFilePath, 'utf8');
                
                // Add user menu initialization if not exists
                if (!jsContent.includes('initUserMenu') && !jsContent.includes('toggleUserMenu')) {
                    // Add initialization call
                    if (jsContent.includes('document.addEventListener(\'DOMContentLoaded\'')) {
                        jsContent = jsContent.replace(
                            /(document\.addEventListener\('DOMContentLoaded',\s*\(\) => {[^}]*)/,
                            '$1\n    // Initialize user menu\n    initUserMenu();'
                        );
                    } else if (jsContent.includes('window.addEventListener(\'load\'')) {
                        jsContent = jsContent.replace(
                            /(window\.addEventListener\('load',\s*\(\) => {[^}]*)/,
                            '$1\n    // Initialize user menu\n    initUserMenu();'
                        );
                    }
                    
                    // Add user menu functions to the end
                    jsContent += getUserMenuJSTemplate();
                    console.log(`✅ Added user menu functionality to ${page.name}.js`);
                }
                
                fs.writeFileSync(jsFilePath, jsContent);
            }
            
        } catch (error) {
            console.log(`❌ Error updating ${page.name}: ${error.message}`);
        }
    }
    
    console.log('\n✅ Navigation update completed!');
    console.log('\n📱 Updated pages:');
    pages.forEach(page => {
        console.log(`   - ${page.name}.html (active: ${page.currentPage})`);
    });
    
    console.log('\n🎯 Navigation includes:');
    console.log('   - Home (/pages/home.html)');
    console.log('   - Discovery (/pages/discovery.html)');  
    console.log('   - Messages (/pages/messages.html)');
    console.log('   - Maps (/pages/maps.html)');
    console.log('   - Calls (/pages/calls.html)');
    console.log('   - Settings (/pages/settings.html)');
    console.log('   - Profile (/pages/profile.html)');
    
    console.log('\n👤 User menu includes:');
    console.log('   - Profile page link');
    console.log('   - Avatar manager link');
    console.log('   - Settings link');
    console.log('   - Logout functionality');
}

// Run the update
updateNavigationForAllPages();
