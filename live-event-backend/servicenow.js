require('dotenv').config();

const INSTANCE_URL = process.env.SERVICENOW_INSTANCE_URL;
const CLIENT_ID = process.env.SERVICENOW_CLIENT_ID;
const CLIENT_SECRET = process.env.SERVICENOW_CLIENT_SECRET;

const EVENT_TABLE = 'x_724896_live_ev_0_event';

async function getAccessToken() {
    console.log('STEP 1: Requesting ServiceNow OAuth token...');

    const credentials = Buffer.from(
        `${CLIENT_ID}:${CLIENT_SECRET}`
    ).toString('base64');

    const response = await fetch(`${INSTANCE_URL}/oauth_token.do`, {
        method: 'POST',
        headers: {
            'Authorization': `Basic ${credentials}`,
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
            grant_type: 'client_credentials'
        })
    });

    console.log('STEP 2: OAuth response received:', response.status);

    const data = await response.json();

    if (!response.ok) {
        console.error('STEP 3: OAuth failed:', data);
        throw new Error(JSON.stringify(data));
    }

    console.log('STEP 3: OAuth authentication successful!');

    const token = data.access_token;
    console.log('OAuth token received successfully');

// const userResponse = await fetch(
//     `${INSTANCE_URL}/api/now/ui/user/current_user`,
//     {
//         headers: {
//             Authorization: `Bearer ${token}`,
//             Accept: 'application/json'
//         }
//     }
// );

// const userData = await userResponse.json();

// console.log('BACKEND OAUTH USER:', userData);

return token;
}

// Reusable ServiceNow Table API request
async function serviceNowRequest(path, method = 'GET', body = null) {
const token = await getAccessToken();

const options = {
    method,
    headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json'
    }
};

if (body !== null) {
    console.log('Sending to ServiceNow:', JSON.stringify(body));
    options.body = JSON.stringify(body);
}

const response = await fetch(`${INSTANCE_URL}${path}`, options);

const responseText = await response.text();

const data = responseText ? JSON.parse(responseText) : null;

if (!response.ok) {
    throw new Error(JSON.stringify(data || {
        message: 'ServiceNow request failed'
    }));
}

console.log('ServiceNow HTTP Status:', response.status);
console.log('ServiceNow Response:', data?.result ?? data);

if (method === 'DELETE' || response.status === 204) {
    return { success: true };
}

return data?.result ?? data;
}

// Fetch all records from a table
async function getTableRecords(tableName) {
const query = new URLSearchParams({
sysparm_limit: '10000',
sysparm_display_value: 'true'
});

return await serviceNowRequest(
    `/api/now/table/${tableName}?${query}`
);

}

// Fetch all events
async function getEvents() {
return await getTableRecords(EVENT_TABLE);
}

// Create an event
async function createEvent(eventData) {
return await serviceNowRequest(
`/api/now/table/${EVENT_TABLE}`,
'POST',
eventData
);
}

// Update an event
async function updateEvent(sysId, eventData) {
    return await serviceNowRequest(
        `/api/now/table/${EVENT_TABLE}/${sysId}`,
        'PATCH',
        eventData
    );
}

// Delete an event
async function deleteEvent(sysId) {
    await serviceNowRequest(
        `/api/now/table/${EVENT_TABLE}/${sysId}`,
        'DELETE'
    );

    return { success: true };
}
// Fetch all artists
async function getArtists() {
    return await getTableRecords('x_724896_live_ev_0_artist');
}

// Create an artist
async function createArtist(artistData) {
    return await serviceNowRequest(
        '/api/now/table/x_724896_live_ev_0_artist',
        'POST',
        artistData
    );
}

// Update an artist
async function updateArtist(sysId, artistData) {
    return await serviceNowRequest(
        `/api/now/table/x_724896_live_ev_0_artist/${sysId}`,
        'PATCH',
        artistData
    );
}

// Delete an artist
async function deleteArtist(sysId) {
    await serviceNowRequest(
        `/api/now/table/x_724896_live_ev_0_artist/${sysId}`,
        'DELETE'
    );

    return { success: true };
}
// Fetch all vendors
async function getVendors() {
    return await getTableRecords('x_724896_live_ev_0_vendor');
}
// Contract Management
async function getContracts() {
    return await getTableRecords('x_724896_live_ev_0_contract_vendor');
}

async function createContract(contractData) {
    return await serviceNowRequest(
        '/api/now/table/x_724896_live_ev_0_contract_vendor',
        'POST',
        contractData
    );
}

async function updateContract(sysId, contractData) {
    return await serviceNowRequest(
        `/api/now/table/x_724896_live_ev_0_contract_vendor/${sysId}`,
        'PATCH',
        contractData
    );
}
// Event Artist Assignment

async function getArtistAssignments() {
    return await getTableRecords('x_724896_live_ev_0_event_artist_assignment');
}

async function createArtistAssignment(assignmentData) {
    return await serviceNowRequest(
        '/api/now/table/x_724896_live_ev_0_event_artist_assignment',
        'POST',
        assignmentData
    );
}

async function updateArtistAssignment(sysId, assignmentData) {
    return await serviceNowRequest(
        `/api/now/table/x_724896_live_ev_0_event_artist_assignment/${sysId}`,
        'PATCH',
        assignmentData
    );
}
// Financial Settlement

async function getSettlements() {
    return await getTableRecords('x_724896_live_ev_0_financial_settlement');
}

async function createSettlement(settlementData) {
    return await serviceNowRequest(
        '/api/now/table/x_724896_live_ev_0_financial_settlement',
        'POST',
        settlementData
    );
}

async function updateSettlement(sysId, settlementData) {
    return await serviceNowRequest(
        `/api/now/table/x_724896_live_ev_0_financial_settlement/${sysId}`,
        'PATCH',
        settlementData
    );
}
// Create a vendor
async function createVendor(vendorData) {
    return await serviceNowRequest(
        '/api/now/table/x_724896_live_ev_0_vendor',
        'POST',
        vendorData
    );
}

// Update a vendor
async function updateVendor(sysId, vendorData) {
    return await serviceNowRequest(
        `/api/now/table/x_724896_live_ev_0_vendor/${sysId}`,
        'PATCH',
        vendorData
    );
}

// Delete a vendor
async function deleteVendor(sysId) {
    await serviceNowRequest(
        `/api/now/table/x_724896_live_ev_0_vendor/${sysId}`,
        'DELETE'
    );

    return { success: true };
}
// Financial Settlement Management

async function getSettlements() {
    return await getTableRecords(
        'x_724896_live_ev_0_financial_settlement'
    );
}

async function createSettlement(settlementData) {
    return await serviceNowRequest(
        '/api/now/table/x_724896_live_ev_0_financial_settlement',
        'POST',
        settlementData
    );
}

async function updateSettlement(sysId, settlementData) {
    return await serviceNowRequest(
        `/api/now/table/x_724896_live_ev_0_financial_settlement/${sysId}`,
        'PATCH',
        settlementData
    );
}
// Fetch dashboard statistics
async function getDashboardStats() {
const [
events,
artists,
vendors,
settlements
] = await Promise.all([
getTableRecords('x_724896_live_ev_0_event'),
getTableRecords('x_724896_live_ev_0_artist'),
getTableRecords('x_724896_live_ev_0_vendor'),
getTableRecords('x_724896_live_ev_0_financial_settlement')
]);

return {
    totalEvents: events.length,
    totalArtists: artists.length,
    totalVendors: vendors.length,
    totalSettlements: settlements.length
};

}

module.exports = {
getAccessToken,
getEvents,
createEvent,
updateEvent,
deleteEvent,
getArtists,
createArtist, 
updateArtist,
deleteArtist,
getVendors,
createVendor,
updateVendor,
deleteVendor,
getContracts,
createContract,
updateContract,
createSettlement,
updateSettlement,
getSettlements,
getArtistAssignments,
createArtistAssignment,
updateArtistAssignment,
getDashboardStats
};