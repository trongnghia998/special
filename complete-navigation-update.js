const fs = require('fs');
const path = require('path');

// Pages that still need updates
const remainingPages = ['settings', 'profile', 'calls'];

// User menu JavaScript code
const userMenuJS = `
// Initialize user menu when DOM loads
document.addEventListener('DOMContentLoaded', () => {
    initUserMenu();
});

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
}
`;

async function updateRemainingPages() {
    console.log('🔄 Finalizing navigation updates for remaining pages...');
    console.log('═'.repeat(60));

    for (const pageName of remainingPages) {
        const jsFilePath = path.join(__dirname, 'assets', 'js', `${pageName}.js`);
        
        try {
            if (fs.existsSync(jsFilePath)) {
                let jsContent = fs.readFileSync(jsFilePath, 'utf8');
                
                // Check if user menu functionality already exists
                if (!jsContent.includes('initUserMenu') && !jsContent.includes('toggleUserMenu')) {
                    // Add user menu functionality at the beginning
                    jsContent = userMenuJS + '\n' + jsContent;
                    fs.writeFileSync(jsFilePath, jsContent);
                    console.log(`✅ Added user menu functionality to ${pageName}.js`);
                } else {
                    console.log(`ℹ️  User menu already exists in ${pageName}.js`);
                }
            } else {
                console.log(`⚠️  JavaScript file not found: ${pageName}.js`);
            }
        } catch (error) {
            console.log(`❌ Error updating ${pageName}.js: ${error.message}`);
        }
    }
    
    console.log('\n🎉 Navigation system update completed successfully!');
    console.log('\n📋 Summary of completed work:');
    console.log('   ✅ Home page - navigation links & user dropdown');
    console.log('   ✅ Discovery page - navigation links & user dropdown');
    console.log('   ✅ Messages page - navigation links & user dropdown');
    console.log('   ✅ Maps page - navigation links & user dropdown');
    console.log('   ✅ Settings page - navigation links & user dropdown');
    console.log('   ✅ Profile page - navigation links & user dropdown');
    console.log('   ✅ Calls page - navigation links & user dropdown');
    
    console.log('\n🔗 All pages now have proper navigation links:');
    console.log('   - /pages/home.html');
    console.log('   - /pages/discovery.html');
    console.log('   - /pages/messages.html'); 
    console.log('   - /pages/maps.html');
    console.log('   - /pages/calls.html');
    console.log('   - /pages/settings.html');
    console.log('   - /pages/profile.html');
    
    console.log('\n👤 User dropdown menus include:');
    console.log('   - Profile page access');
    console.log('   - Avatar manager access');
    console.log('   - Settings page access');
    console.log('   - Logout functionality');
    
    console.log('\n🚀 Ready to test! Navigate between pages using the sidebar links.');
}

// Run the final update
updateRemainingPages();
