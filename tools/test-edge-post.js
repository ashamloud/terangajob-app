async function testEdgeFunction() {
    try {
        const response = await fetch('https://hazwqgnhrshbewqzwkhy.supabase.co/functions/v1/secure-escrow', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhhendxZ25ocnNoYmV3cXp3a2h5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIzMjM4ODIsImV4cCI6MjA4Nzg5OTg4Mn0.cbXk8xupekdAa5Tnj4Zn_uY2-oqPssBxXdOeaw_YbPY',
                'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c`
            },
            body: JSON.stringify({ action: 'create_escrow' })
        });
        const text = await response.text();
        console.log(`Status: ${response.status}`);
        console.log(`Body: ${text}`);
    } catch (e) {
        console.error(e);
    }
}
testEdgeFunction();
