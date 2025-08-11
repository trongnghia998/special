const fs = require('fs');
const path = require('path');

// Standard navigation sidebar template
const getStandardSidebar = (currentPage) => `        <aside class="col-span-12 lg:col-span-3 h-fit sticky top-8">
            <div class="glass-pane p-4 rounded-2xl space-y-2">
                <div class="relative">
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
                            <a href="/profile.html" class="flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700/50 rounded-lg transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
                                    <circle cx="12" cy="7" r="4"/>
                                </svg>
                                Hồ sơ của tôi
                            </a>
                            <a href="/avatar-manager.html" class="flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700/50 rounded-lg transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                    <polyline points="17,8 12,3 7,8"></polyline>
                                    <line x1="12" y1="3" x2="12" y2="15"></line>
                                </svg>
                                Quản lý Avatar
                            </a>
                            <a href="/settings.html" class="flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700/50 rounded-lg transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <circle cx="12" cy="12" r="3"/>
                                    <path d="M12 1v6m0 6v6m11-7h-6m-6 0H1m16.24-3.76l-4.24 4.24M6 6l4.24 4.24m8.52 2.52l-4.24-4.24M6 18l4.24-4.24"/>
                                </svg>
                                Cài đặt
                            </a>
                            <hr class="border-gray-700/50 my-1">
                            <button onclick="handleLogout()" class="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-400 hover:bg-red-900/20 rounded-lg transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1-2-2h4"/>
                                    <polyline points="16,17 21,12 16,7"/>
                                    <path d="M21 12H9"/>
                                </svg>
                                Đăng xuất
                            </button>
                        </div>
                    </div>
                </div>
                <hr class="border-gray-700/50"/>
                <nav id="main-nav" class="flex flex-col space-y-2">
                    <a href="/home.html" data-page="home" class="nav-link flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-colors ${currentPage === 'home' ? 'text-white bg-gray-500/20' : 'hover:bg-gray-800/50'}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                        <span>Trang chủ</span>
                    </a>
                    <a href="/discovery.html" data-page="discovery" class="nav-link flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-colors ${currentPage === 'discovery' ? 'text-white bg-gray-500/20' : 'hover:bg-gray-800/50'}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                        <span>Khám phá</span>
                    </a>
                    <a href="/messages.html" data-page="messages" class="nav-link flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-colors ${currentPage === 'messages' ? 'text-white bg-gray-500/20' : 'hover:bg-gray-800/50'}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                        <span>Tin nhắn</span>
                    </a>
                    <a href="/maps.html" data-page="maps" class="nav-link flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-colors ${currentPage === 'maps' ? 'text-white bg-gray-500/20' : 'hover:bg-gray-800/50'}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                        <span>Bản đồ</span>
                    </a>
                     <a href="/settings.html" data-page="settings" class="nav-link flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-colors ${currentPage === 'settings' ? 'text-white bg-gray-500/20' : 'hover:bg-gray-800/50'}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                        <span>Cài đặt</span>
                    </a>
                    <a href="/profile.html" data-page="profile" class="nav-link flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-colors ${currentPage === 'profile' ? 'text-white bg-gray-500/20' : 'hover:bg-gray-800/50'}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                        <span>Hồ sơ</span>
                    </a>
                </nav>
            </div>
        </aside>`;

// List of pages to synchronize (excluding home since it's our template)
const pages = [
    { file: 'discovery.html', currentPage: 'discovery' },
    { file: 'messages.html', currentPage: 'messages' },
    { file: 'maps.html', currentPage: 'maps' },
    { file: 'settings.html', currentPage: 'settings' },
    { file: 'profile.html', currentPage: 'profile' }
];

async function synchronizeSidebarNavigation() {
    console.log('🔄 Đồng bộ thanh chức năng với tất cả các trang...');
    console.log('═'.repeat(60));

    for (const page of pages) {
        const filePath = path.join(__dirname, 'pages', page.file);
        
        try {
            if (fs.existsSync(filePath)) {
                let content = fs.readFileSync(filePath, 'utf8');
                
                // Find and replace the sidebar section
                const sidebarRegex = /<aside class="col-span-12 lg:col-span-3[^>]*>[\s\S]*?<\/aside>/;
                
                if (sidebarRegex.test(content)) {
                    const standardSidebar = getStandardSidebar(page.currentPage);
                    content = content.replace(sidebarRegex, standardSidebar);
                    
                    fs.writeFileSync(filePath, content);
                    console.log(`✅ Đồng bộ thanh chức năng cho ${page.file}`);
                } else {
                    console.log(`⚠️  Không tìm thấy sidebar trong ${page.file}`);
                }
                
            } else {
                console.log(`❌ File không tồn tại: ${page.file}`);
            }
            
        } catch (error) {
            console.log(`❌ Lỗi khi cập nhật ${page.file}: ${error.message}`);
        }
    }

    console.log('\n🎉 Hoàn thành đồng bộ thanh chức năng!');
    console.log('\n📋 Tất cả các trang giờ đây có:');
    console.log('   ✅ Cùng một thiết kế user avatar dropdown');
    console.log('   ✅ Cùng một navigation menu');
    console.log('   ✅ Cùng một layout và styling');
    console.log('   ✅ Active state cho trang hiện tại');
    console.log('   ✅ User menu với logout functionality');
    
    console.log('\n🔗 Navigation links bao gồm:');
    console.log('   - Trang chủ (/home.html)');
    console.log('   - Khám phá (/discovery.html)');
    console.log('   - Tin nhắn (/messages.html)');
    console.log('   - Bản đồ (/maps.html)');
    console.log('   - Cài đặt (/settings.html)');
    console.log('   - Hồ sơ (/profile.html)');
    
    console.log('\n👤 User dropdown menu:');
    console.log('   - Hồ sơ của tôi');
    console.log('   - Quản lý Avatar');
    console.log('   - Cài đặt');
    console.log('   - Đăng xuất');
}

// Run the synchronization
synchronizeSidebarNavigation();
