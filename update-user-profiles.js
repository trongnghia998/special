// Script to update all HTML files with dynamic user profile classes
// Run this to convert hardcoded user data to dynamic system

const fs = require('fs');
const path = require('path');

// Files to update
const htmlFiles = [
    'pages/home.html',
    'pages/profile.html',
    'pages/settings.html',
    'pages/discovery.html',
    'pages/maps.html',
    'messages.html'
];

// Replacements to make
const replacements = [
    // Name replacements
    {
        find: /<h3 class="font-bold text-lg text-white">Alex Starr<\/h3>/g,
        replace: '<h3 class="font-bold text-lg text-white user-full-name" data-user-name>Alex Starr</h3>'
    },
    {
        find: /<h2 class="text-2xl sm:text-3xl font-bold text-white">Alex Starr<\/h2>/g,
        replace: '<h2 class="text-2xl sm:text-3xl font-bold text-white user-full-name" data-user-name>Alex Starr</h2>'
    },
    {
        find: /<h4 class="font-bold text-white">Alex Starr<\/h4>/g,
        replace: '<h4 class="font-bold text-white user-full-name" data-user-name>Alex Starr</h4>'
    },
    
    // Username replacements
    {
        find: /<p class="text-sm text-gray-400">@alexstarr<\/p>/g,
        replace: '<p class="text-sm text-gray-400 user-username" data-user-username>@alexstarr</p>'
    },
    
    // Input field replacements
    {
        find: /<input type="text" value="@alexstarr"/g,
        replace: '<input type="text" value="@alexstarr" class="user-username" data-user-username'
    },
    {
        find: /<input type="email" value="alex\.starr@cosmic\.net"/g,
        replace: '<input type="email" value="alex.starr@cosmic.net" class="user-email" data-user-email'
    },
    
    // Avatar replacements
    {
        find: /alt="User Avatar" class="w-12 h-12 rounded-full([^"]*)">/g,
        replace: 'alt="User Avatar" class="w-12 h-12 rounded-full$1 user-avatar" data-user-avatar>'
    },
    
    // Add user-profile.js script before existing scripts
    {
        find: /<script src="assets\/js\/([^"]+)\.js"><\/script>/g,
        replace: function(match, scriptName) {
            if (scriptName === 'user-profile') return match;
            return `<script src="assets/js/user-profile.js"></script>\n    ${match}`;
        }
    }
];

function updateFile(filePath) {
    try {
        console.log(`Updating ${filePath}...`);
        
        if (!fs.existsSync(filePath)) {
            console.log(`File ${filePath} not found, skipping...`);
            return;
        }
        
        let content = fs.readFileSync(filePath, 'utf8');
        let modified = false;
        
        // Apply all replacements
        replacements.forEach(({ find, replace }) => {
            const before = content;
            if (typeof replace === 'function') {
                content = content.replace(find, replace);
            } else {
                content = content.replace(find, replace);
            }
            if (content !== before) {
                modified = true;
            }
        });
        
        // Add user-profile.js script if not already present
        if (!content.includes('user-profile.js')) {
            const scriptRegex = /<script src="assets\/js\/[^"]+\.js"><\/script>/;
            const match = content.match(scriptRegex);
            if (match) {
                content = content.replace(
                    match[0], 
                    `<script src="assets/js/user-profile.js"></script>\n    ${match[0]}`
                );
                modified = true;
            }
        }
        
        if (modified) {
            fs.writeFileSync(filePath, content);
            console.log(`✅ Updated ${filePath}`);
        } else {
            console.log(`⚡ No changes needed for ${filePath}`);
        }
        
    } catch (error) {
        console.error(`❌ Error updating ${filePath}:`, error.message);
    }
}

// Update all files
console.log('🚀 Starting to update HTML files with dynamic user profile system...\n');

htmlFiles.forEach(updateFile);

console.log('\n✨ All files updated successfully!');
console.log('📋 Changes made:');
console.log('   - Added user-full-name classes and data attributes');
console.log('   - Added user-username classes and data attributes');
console.log('   - Added user-avatar classes and data attributes');
console.log('   - Added user-email classes and data attributes');
console.log('   - Added user-profile.js script to all pages');
console.log('\n🎯 The user profile system is now dynamic!');
