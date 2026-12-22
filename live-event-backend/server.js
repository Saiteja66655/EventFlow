const express = require('express');
const cors = require('cors');
require('dotenv').config();
const crypto = require('crypto');

const {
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
getSettlements,
createSettlement,
updateSettlement,
getArtistAssignments,
createArtistAssignment,
updateArtistAssignment,
getDashboardStats
} = require('./servicenow');

const app = express();

app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true
}));


app.use(express.json());
const session = require('express-session');

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 30 * 60 * 1000
    }
}));
// Role-based authorization middleware
const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.session.user) {
            return res.status(401).json({
                message: 'Please log in first.'
            });
        }

        const userRoles = req.session.user.roles || [];

        const isAdmin = userRoles.includes('admin');

        const hasPermission = isAdmin || allowedRoles.some(role =>
            userRoles.includes(role) ||
            userRoles.includes(`x_724896_live_ev_0.${role}`)
        );

        if (!hasPermission) {
            return res.status(403).json({
                message: 'You do not have permission to perform this action.'
            });
        }

        next();
    };
};
// Start ServiceNow Login
app.get('/auth/login', (req, res) => {
    const state = crypto.randomBytes(32).toString('hex');

    req.session.oauthState = state;

    const params = new URLSearchParams({
        response_type: 'code',
        client_id: process.env.SERVICENOW_AUTH_CLIENT_ID,
        redirect_uri: process.env.SERVICENOW_AUTH_REDIRECT_URI,
        scope: 'useraccount',
        state: state
    });

    res.redirect(
        `${process.env.SERVICENOW_INSTANCE_URL}/oauth_auth.do?${params.toString()}`
    );
});
// ServiceNow OAuth Callback
app.get('/auth/callback', async (req, res) => {
    console.log('AUTH CALLBACK HIT');
    try {
        const { code, state, error } = req.query;

        if (error) {
            return res.status(401).send('ServiceNow login was denied.');
        }

        if (!code || !state || state !== req.session.oauthState) {
            return res.status(400).send('Invalid OAuth response or state mismatch.');
        }

        const tokenParams = new URLSearchParams({
            grant_type: 'authorization_code',
            code: code,
            redirect_uri: process.env.SERVICENOW_AUTH_REDIRECT_URI,
            client_id: process.env.SERVICENOW_AUTH_CLIENT_ID,
            client_secret: process.env.SERVICENOW_AUTH_CLIENT_SECRET,
            state: state
        });

        const response = await fetch(
            `${process.env.SERVICENOW_INSTANCE_URL}/oauth_token.do`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: tokenParams
            }
        );

        const data = await response.json();

        if (!response.ok || !data.access_token) {
            throw new Error(data.error_description || 'Token exchange failed.');
        }

        req.session.servicenowAccessToken = data.access_token;
        const userResponse = await fetch(
    `${process.env.SERVICENOW_INSTANCE_URL}/api/now/ui/user/current_user`,
    {
        headers: {
            Authorization: `Bearer ${data.access_token}`,
            Accept: 'application/json'
        }
    }
);

const userData = await userResponse.json();
req.session.user = {
    sysId: userData.result.user_sys_id,
    username: userData.result.user_name,
    displayName: userData.result.user_display_name
};
const rolesResponse = await fetch(
    `${process.env.SERVICENOW_INSTANCE_URL}/api/x_724896_live_ev_0/eventflow_current_user_roles/current-user-roles`,
    {
        headers: {
            Authorization: `Bearer ${data.access_token}`,
            Accept: 'application/json'
        }
    }
);

console.log('SCRIPTED ROLE API STATUS:', rolesResponse.status);

const rolesData = await rolesResponse.json();

console.log('SCRIPTED ROLE API RESPONSE:', JSON.stringify(rolesData, null, 2));

const userRoles = rolesData.result?.roles || rolesData.roles || [];

req.session.user.roles = [...new Set(userRoles)];

console.log('FINAL USER ROLES:', req.session.user.roles);

console.log('LOGGED IN USER:', userData);
        console.log('OAuth token response fields:', Object.keys(data));
        req.session.servicenowRefreshToken = data.refresh_token;
        delete req.session.oauthState;

        req.session.save((err) => {
            if (err) {
                return res.status(500).send('Unable to create login session.');
            }

            res.redirect('http://localhost:5173/');
        });

    } catch (error) {
        console.error('OAuth callback error:', error.message);
        res.status(500).send('ServiceNow authentication failed.');
    }
});
// Check Authentication Session
app.get('/auth/status', (req, res) => {
    res.json({
        authenticated: !!req.session.servicenowAccessToken,
        user: req.session.user || null,
        roles: req.session.user?.roles || []
    });
});
app.post('/auth/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                message: 'Logout failed'
            });
        }

        res.clearCookie('connect.sid');
        res.json({
            message: 'Logged out successfully'
        });
    });
});
// Health check
app.get('/', (req, res) => {
res.json({
message: 'Live Event Operations Backend is running!',
status: 'success'
});
});

// Authentication test
app.get('/api/test-connection', async (req, res) => {
try {
const token = await getAccessToken();

    res.json({
        status: 'success',
        tokenReceived: !!token
    });
} catch (error) {
    res.status(500).json({
        status: 'error',
        message: error.message
    });
}

});

// Get all events
app.get('/api/events', async (req, res) => {
try {
const events = await getEvents();

    res.json({
        status: 'success',
        count: events.length,
        data: events
    });
} catch (error) {
    res.status(500).json({
        status: 'error',
        message: error.message
    });
}

});

// Create event
app.post('/api/events', async (req, res) => {
try {
const event = await createEvent(req.body);

    res.status(201).json({
        status: 'success',
        message: 'Event created successfully',
        data: event
    });
} catch (error) {
    res.status(500).json({
        status: 'error',
        message: error.message
    });
}

});

// Update event
app.patch('/api/events/:sysId', async (req, res) => {
try {
if (!/^[a-f0-9]{32}$/i.test(req.params.sysId)) {
return res.status(400).json({
status: 'error',
message: 'Invalid event ID'
});
}

    const event = await updateEvent(req.params.sysId, req.body);

    res.json({
        status: 'success',
        message: 'Event updated successfully',
        data: event
    });
} catch (error) {
    res.status(500).json({
        status: 'error',
        message: error.message
    });
}

});

// Delete event
app.delete('/api/events/:sysId', async (req, res) => {
try {
if (!/^[a-f0-9]{32}$/i.test(req.params.sysId)) {
return res.status(400).json({
status: 'error',
message: 'Invalid event ID'
});
}

    await deleteEvent(req.params.sysId);

    res.json({
        status: 'success',
        message: 'Event deleted successfully'
    });
} catch (error) {
    res.status(500).json({
        status: 'error',
        message: error.message
    });
}

});
// Get all artists
app.get('/api/artists', async (req, res) => {
    try {
        const artists = await getArtists();

        res.json({
            status: 'success',
            count: artists.length,
            data: artists
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

// Create artist
app.post(
    '/api/artists',
    requireRole('artist_coordinator'),
    async (req, res) => {
    try {
        const artist = await createArtist(req.body);

        res.status(201).json({
            status: 'success',
            message: 'Artist created successfully',
            data: artist
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

// Update artist
app.patch(
    '/api/artists/:sysId',
    requireRole('artist_coordinator'),
    async (req, res) => {
    try {
        if (!/^[a-f0-9]{32}$/i.test(req.params.sysId)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid artist ID'
            });
        }

        const artist = await updateArtist(req.params.sysId, req.body);

        res.json({
            status: 'success',
            message: 'Artist updated successfully',
            data: artist
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

// Delete artist
app.delete(
    '/api/artists/:sysId',
    requireRole('artist_coordinator'),
    async (req, res) => {
    try {
        if (!/^[a-f0-9]{32}$/i.test(req.params.sysId)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid artist ID'
            });
        }

        await deleteArtist(req.params.sysId);

        res.json({
            status: 'success',
            message: 'Artist deleted successfully'
        });
    } catch (error) {
        console.error('DELETE ARTIST ERROR:', error);
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});
// Get all vendors
app.get('/api/vendors', async (req, res) => {
    try {
        const vendors = await getVendors();

        res.json({
            status: 'success',
            count: vendors.length,
            data: vendors
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

// Create vendor
app.post(
    '/api/vendors',
    requireRole('vendor_manager'),
    async (req, res) => {
        try {
            const vendor = await createVendor(req.body);

            res.status(201).json({
                status: 'success',
                message: 'Vendor created successfully',
                data: vendor
            });
        } catch (error) {
            res.status(500).json({
                status: 'error',
                message: error.message
            });
        }
    }
);

// Update vendor
app.patch(
    '/api/vendors/:sysId',
    requireRole('vendor_manager'),
    async (req, res) => {
        try {
            if (!/^[a-f0-9]{32}$/i.test(req.params.sysId)) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Invalid vendor ID'
                });
            }

            const vendor = await updateVendor(req.params.sysId, req.body);

            res.json({
                status: 'success',
                message: 'Vendor updated successfully',
                data: vendor
            });
        } catch (error) {
            res.status(500).json({
                status: 'error',
                message: error.message
            });
        }
    }
);

// Delete vendor
app.delete(
    '/api/vendors/:sysId',
    requireRole('vendor_manager'),
    async (req, res) => {
        try {
            if (!/^[a-f0-9]{32}$/i.test(req.params.sysId)) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Invalid vendor ID'
                });
            }

            await deleteVendor(req.params.sysId);

            res.json({
                status: 'success',
                message: 'Vendor deleted successfully'
            });
        } catch (error) {
            console.error('DELETE VENDOR ERROR:', error);
            res.status(500).json({
                status: 'error',
                message: error.message
            });
        }
    }
);
// ===============================
// CONTRACT MANAGEMENT APIs
// ===============================

app.get('/api/contracts', requireRole('vendor_manager', 'finance_head', 'event_manager', 'viewer'), async (req, res) => {
    try {
        const contracts = await getContracts();
        res.json({ data: contracts });
    } catch (error) {
        console.error('Error fetching contracts:', error);
        res.status(500).json({ message: 'Failed to fetch contracts' });
    }
});

app.post('/api/contracts', requireRole('vendor_manager'), async (req, res) => {
    try {
        const contract = await createContract(req.body);
        res.status(201).json({ data: contract });
    } catch (error) {
        console.error('Error creating contract:', error);
        res.status(500).json({ message: 'Failed to create contract' });
    }
});

app.patch('/api/contracts/:sysId', requireRole('vendor_manager', 'finance_head'), async (req, res) => {
    try {
        const contract = await updateContract(req.params.sysId, req.body);
        res.json({ data: contract });
    } catch (error) {
        console.error('Error updating contract:', error);
        res.status(500).json({ message: 'Failed to update contract' });
    }
});
// FINANCIAL SETTLEMENT ROUTES

app.get('/api/settlements', requireRole('finance', 'finance_head', 'viewer'), async (req, res) => {
    try {
        const settlements = await getSettlements();
        res.json({ success: true, data: settlements });
    } catch (error) {
        console.error('Get settlements error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch settlements' });
    }
});

app.post('/api/settlements', requireRole('finance'), async (req, res) => {
    try {
        const settlement = await createSettlement(req.body);
        res.status(201).json({ success: true, data: settlement });
    } catch (error) {
        console.error('Create settlement error:', error);
        res.status(500).json({ success: false, message: 'Failed to create settlement' });
    }
});

app.patch('/api/settlements/:sysId', requireRole('finance', 'finance_head'), async (req, res) => {
    try {
        const settlement = await updateSettlement(req.params.sysId, req.body);
        res.json({ success: true, data: settlement });
    } catch (error) {
        console.error('Update settlement error:', error);
        res.status(500).json({ success: false, message: 'Failed to update settlement' });
    }
});
// Artist Assignment Routes

app.get('/api/artist-assignments', requireRole('event_manager', 'artist_coordinator', 'viewer'), async (req, res) => {
    try {
        const assignments = await getArtistAssignments();
        res.json({ data: assignments });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

app.post('/api/artist-assignments', requireRole('event_manager', 'artist_coordinator'), async (req, res) => {
    try {
        const assignment = await createArtistAssignment(req.body);
        res.status(201).json(assignment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

app.patch('/api/artist-assignments/:sysId', requireRole('event_manager', 'artist_coordinator'), async (req, res) => {
    try {
        const assignment = await updateArtistAssignment(req.params.sysId, req.body);
        res.json(assignment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});
// Dashboard statistics
app.get('/api/dashboard-stats', async (req, res) => {
try {
const stats = await getDashboardStats();

    res.json({
        status: 'success',
        data: stats
    });
} catch (error) {
    res.status(500).json({
        status: 'error',
        message: error.message
    });
}

});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
console.log('Backend running at http://localhost:' + PORT);
});