// Test registration API
const testData = {
    firstName: 'Nguyen',
    lastName: 'Test', 
    email: 'test@example.com',
    password: '123456',
    confirmPassword: '123456',
    dateOfBirth: {
        day: 15,
        month: 5,
        year: 2000
    },
    gender: 'male',
    bio: 'Test bio'
};

fetch('http://localhost:3000/api/auth/register', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
    },
    body: JSON.stringify(testData)
})
.then(response => response.json())
.then(data => {
    console.log('API Response:', data);
})
.catch(error => {
    console.error('API Error:', error);
});
