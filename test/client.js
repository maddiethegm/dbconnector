const axios = require('axios');
const generateUUID = require('uuid').v4;

async function testQuery(table, operation, params) {
    try {
        const response = await axios.post('http://localhost:3100/api/query', {
            table,
            operation,
            params
        });
        console.log(`[${operation.toUpperCase()} ${table}]`, response.data);
    } catch (error) {
        console.error('Error executing query:', error.response ? error.response.data : error.message);
    }
}

// Example usage:
(async () => {
    const ID1 = generateUUID();
    const ID2 = generateUUID();
    const ID3 = generateUUID();
    const ID4 = generateUUID();

    console.log('\n=== Testing JSON Backend ===');

    // CREATE: Ensure all required fields are present
    await testQuery('test', 'CREATE', { 
        Name: 'Test Item',
        Text: `A sample item created with ID: ${ID1}`,
        ID: ID1, // Assuming an ID is needed for identification or to prevent conflicts
    });

    await testQuery('test', 'CREATE', { 
        Name: 'Test Item 2',
        Text: `Another item created with ID: ${ID2}`,
        ID: ID2,
    });

    await testQuery('test', 'CREATE', { 
        Name: 'Test Item 3',
        Text: `Third item created with ID: ${ID3}`,
        ID: ID3,
    });

    await testQuery('test', 'CREATE', { 
        Name: 'Test Item 4',
        Text: `Fourth item created with ID: ${ID4}`,
        ID: ID4,
    });

    // UPDATE: Ensure both the ID and at least one field to update are present. ID must be the LAST field.
    await testQuery('test', 'UPDATE', {
        Name: 'Tested item name',  
        Text: `Updated item text successfully for item: ${ID2}`,
        ID: ID2
    });

    // READ: Ensure the ID is present
    await testQuery('test', 'READ', {
        ID : ID1
    } );

    // READ: See all rows in a table
    await testQuery('test', 'READ', {
        Name: 'Tested item name',
    });

    // READ: See all rows in a table with partial match
    await testQuery('test', 'READ', {
        partialMatch: true,
        Name: 'Test',
    });

    // DELETE: Ensure the ID is present
    await testQuery('test', 'DELETE', { 
        ID: ID3
    });


})();