import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Wifi } from 'lucide-react';
import io from 'socket.io-client';

// Use dynamic host based on current location
const SOCKET_URL = window.location.hostname === 'localhost' ? 'http://localhost:3006' : `http://${window.location.hostname}:3006`;

function LiveConnectionCounter() {
    const [activeUsers, setActiveUsers] = useState(0);
    const [connectionStatus, setConnectionStatus] = useState('connecting');

    useEffect(() => {
        console.log('LiveConnectionCounter: Initializing socket connection...');
        
        const socket = io(SOCKET_URL, {
            transports: ['websocket', 'polling']
        });

        socket.on('connect', () => {
            console.log('LiveConnectionCounter: Connected to server with ID:', socket.id);
            setConnectionStatus('connected');
        });

        socket.on('activeUsers', (count) => {
            console.log('LiveConnectionCounter: Received activeUsers event, count:', count);
            setActiveUsers(count);
        });

        socket.on('connect_error', (error) => {
            console.error('LiveConnectionCounter: Connection error:', error);
            setConnectionStatus('error');
        });

        socket.on('disconnect', (reason) => {
            console.log('LiveConnectionCounter: Disconnected from server:', reason);
            setConnectionStatus('disconnected');
        });

        return () => {
            console.log('LiveConnectionCounter: Cleaning up socket connection');
            socket.disconnect();
        };
    }, []);

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Live Connections</CardTitle>
                <div className="flex items-center gap-2">
                    <Wifi className="h-4 w-4 text-muted-foreground" />
                    <span className={`text-xs ${
                        connectionStatus === 'connected' ? 'text-green-500' : 
                        connectionStatus === 'error' ? 'text-red-500' : 
                        'text-yellow-500'
                    }`}>
                        {connectionStatus === 'connected' ? '●' : 
                         connectionStatus === 'error' ? '✗' : '◌'}
                    </span>
                </div>
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold flex items-center gap-2">
                    <span className={`${
                        activeUsers > 0 ? 'text-green-500' : 'text-gray-400'
                    }`}>●</span> 
                    {activeUsers}
                </div>
                <p className="text-xs text-muted-foreground">
                    {activeUsers === 1 ? 'Active Connection' : 'Active Connections'}
                    {connectionStatus !== 'connected' && (
                        <span className="ml-1 text-yellow-500">({connectionStatus})</span>
                    )}
                </p>
            </CardContent>
        </Card>
    );
}

export default LiveConnectionCounter;