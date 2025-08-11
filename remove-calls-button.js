const fs = require('fs');
const path = require('path');

// All HTML files to update
const htmlFiles = [
    'pages/discovery.html',
    'pages/messages.html', 
    'pages/maps.html',
    'pages/settings.html',
    'pages/profile.html'
];

async function removeCallsButton() {
    console.log('🔄 Removing "Cuộc gọi" button from all navigation...');
    console.log('═'.repeat(60));

    for (const htmlFile of htmlFiles) {
        const filePath = path.join(__dirname, htmlFile);
        
        try {
            if (fs.existsSync(filePath)) {
                let content = fs.readFileSync(filePath, 'utf8');
                
                // Pattern to match the entire calls button
                const callsButtonPattern = /\s*<a href="\/calls\.html"[^>]*>[\s\S]*?<span>Cuộc gọi<\/span>[\s\S]*?<\/a>\s*/g;
                
                if (content.match(callsButtonPattern)) {
                    content = content.replace(callsButtonPattern, '');
                    fs.writeFileSync(filePath, content);
                    console.log(`✅ Removed "Cuộc gọi" button from ${htmlFile}`);
                } else {
                    console.log(`ℹ️  "Cuộc gọi" button not found in ${htmlFile}`);
                }
                
            } else {
                console.log(`⚠️  File not found: ${htmlFile}`);
            }
            
        } catch (error) {
            console.log(`❌ Error updating ${htmlFile}: ${error.message}`);
        }
    }

    console.log('\n🎉 Removal completed!');
    console.log('\n📋 Navigation now includes:');
    console.log('   ✅ Home');
    console.log('   ✅ Discovery');
    console.log('   ✅ Messages');
    console.log('   ✅ Maps');
    console.log('   ✅ Settings');
    console.log('   ✅ Profile');
    console.log('   ❌ Calls (removed)');
}

// Run the removal
removeCallsButton();
