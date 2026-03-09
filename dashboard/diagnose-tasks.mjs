import { collection, getDocs, db } from './lib/firebase.js';

async function diagnoseTasks() {
    try {
        const tasksRef = collection(db, 'tasks');
        const snapshot = await getDocs(tasksRef);
        console.log(`Total tasks found: ${snapshot.size}`);

        snapshot.docs.forEach(doc => {
            const data = doc.data();
            console.log(`ID: ${doc.id}`);
            console.log(`- Title: ${data.title}`);
            console.log(`- Status: ${data.status}`);
            console.log(`- CreatedAt: ${data.createdAt ? 'exists' : 'MISSING'}`);
            console.log('---');
        });
    } catch (error) {
        console.error('Diagnosis failed:', error);
    }
}

diagnoseTasks();
