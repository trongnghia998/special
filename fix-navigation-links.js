const fs = require('fs');
const path = require('path');

// All HTML files to update
const htmlFiles = [
    'pages/home.html',
    'pages/discovery.html', 
    'pages/messages.html',
    'pages/maps.html',
    'pages/settings.html',
    'pages/profile.html',
    'pages/calls.html',
    'pages/friend-profile.html'
];

async function updateNavigationLinks() {
    console.log('🔄 Updating navigation links to remove /pages/ prefix...');
    console.log('═'.repeat(60));

    for (const htmlFile of htmlFiles) {
        const filePath = path.join(__dirname, htmlFile);
        
        try {
            if (fs.existsSync(filePath)) {
                let content = fs.readFileSync(filePath, 'utf8');
                
                // Replace all navigation links
                const replacements = [
                    { from: 'href="/pages/home.html"', to: 'href="/home.html"' },
                    { from: 'href="/pages/discovery.html"', to: 'href="/discovery.html"' },
                    { from: 'href="/pages/messages.html"', to: 'href="/messages.html"' },
                    { from: 'href="/pages/maps.html"', to: 'href="/maps.html"' },
                    { from: 'href="/pages/calls.html"', to: 'href="/calls.html"' },
                    { from: 'href="/pages/settings.html"', to: 'href="/settings.html"' },
                    { from: 'href="/pages/profile.html"', to: 'href="/profile.html"' },
                    { from: 'href="/pages/avatar-manager.html"', to: 'href="/avatar-manager.html"' },
                    { from: 'href="/pages/login.html"', to: 'href="/login.html"' },
                    { from: 'href="/pages/register.html"', to: 'href="/register.html"' }
                ];
                
                let hasChanges = false;
                replacements.forEach(({ from, to }) => {
                    if (content.includes(from)) {
                        content = content.replace(new RegExp(from, 'g'), to);
                        hasChanges = true;
                    }
                });
                
                if (hasChanges) {
                    fs.writeFileSync(filePath, content);
                    console.log(`✅ Updated navigation links in ${htmlFile}`);
                } else {
                    console.log(`ℹ️  No changes needed in ${htmlFile}`);
                }
                
            } else {
                console.log(`⚠️  File not found: ${htmlFile}`);
            }
            
        } catch (error) {
            console.log(`❌ Error updating ${htmlFile}: ${error.message}`);
        }
    }

    console.log('\n🎉 Navigation links update completed!');
    console.log('\n📋 Updated paths:');
    console.log('   - /home.html (instead of /pages/home.html)');
    console.log('   - /discovery.html (instead of /pages/discovery.html)');
    console.log('   - /messages.html (instead of /pages/messages.html)');
    console.log('   - /maps.html (instead of /pages/maps.html)');
    console.log('   - /calls.html (instead of /pages/calls.html)');
    console.log('   - /settings.html (instead of /pages/settings.html)');
    console.log('   - /profile.html (instead of /pages/profile.html)');
    console.log('   - /avatar-manager.html');
    console.log('   - /login.html');
    console.log('   - /register.html');
    
    console.log('\n🚀 Now all links should work correctly!');
    console.log('   Login will redirect to http://localhost:3000/home.html');
    console.log('   Navigation links will work between pages');
}

// Run the update
updateNavigationLinks();
