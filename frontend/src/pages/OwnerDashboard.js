import React, { useState, useEffect, useContext } from 'react';
import api from '../api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { FaRupeeSign, FaRoute, FaCalendarWeek, FaCalendarDay, FaCalendarAlt, FaSync } from 'react-icons/fa';
import { AuthContext } from '../context/AuthContext';

const OwnerDashboard = () => {
  const [analytics, setAnalytics] = useState({});
  const [weeklyData, setWeeklyData] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useContext(AuthContext);

  useEffect(() => {
    if (user && user.role === 'owner') {
      fetchAnalytics();
      fetchDrivers();
      
      // Set up real-time updates every 10 seconds
      const interval = setInterval(() => {
        fetchAnalytics();
        fetchDrivers();
      }, 10000);
      
      return () => clearInterval(interval);
    }
  }, [user]);

  if (!user || user.role !== 'owner') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">🚫</div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Access Denied</h1>
          <p className="text-gray-600">You need owner privileges to access this dashboard.</p>
        </div>
      </div>
    );
  }

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      // Add cache-busting parameter
      const timestamp = Date.now();
      const [daily, weekly, monthly] = await Promise.all([
        api.get(`/api/analytics/daily?_t=${timestamp}`),
        api.get(`/api/analytics/weekly?_t=${timestamp}`),
        api.get(`/api/analytics/monthly?_t=${timestamp}`)
      ]);
      
      console.log('Fresh analytics data:', { daily: daily.data, weekly: weekly.data, monthly: monthly.data });
      setAnalytics({
        daily: daily.data,
        weekly: weekly.data,
        monthly: monthly.data
      });
      setWeeklyData(weekly.data.days || []);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error fetching analytics:', err);
      // Reset to zero on error
      setAnalytics({ daily: { totalDistance: 0, totalEarnings: 0, shifts: 0 }, weekly: { totalDistance: 0, totalEarnings: 0, shifts: 0 }, monthly: { totalDistance: 0, totalEarnings: 0, shifts: 0 } });
      setWeeklyData([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    // Clear any cached data
    setAnalytics({ daily: { totalDistance: 0, totalEarnings: 0, shifts: 0 }, weekly: { totalDistance: 0, totalEarnings: 0, shifts: 0 }, monthly: { totalDistance: 0, totalEarnings: 0, shifts: 0 } });
    setWeeklyData([]);
    fetchAnalytics();
    fetchDrivers();
    setTimeout(() => setRefreshing(false), 1000);
  };

  const fetchDrivers = async () => {
    try {
      const res = await api.get('/api/drivers');
      setDrivers(res.data);
    } catch (err) {
      console.error('Error fetching drivers:', err);
    }
  };


  const handleExport = async () => {
    try {
      const dateParam = new Date().toISOString().slice(0, 10);
      const res = await api.get(`/api/analytics/export?date=${dateParam}`, {
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `analytics-${dateParam}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6 rounded-xl mb-6 shadow-lg">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold mb-2">Owner Analytics Dashboard</h1>
              <p className="text-purple-100">Monitor your fleet's performance and earnings</p>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={handleRefresh}
                disabled={refreshing}
                className="bg-white text-purple-600 px-4 py-2 rounded-lg font-semibold hover:bg-purple-50 transition-colors flex items-center disabled:opacity-50"
              >
                <FaSync className={`mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </button>
              <button
                onClick={handleExport}
                className="bg-white text-purple-600 px-4 py-2 rounded-lg font-semibold hover:bg-purple-50 transition-colors flex items-center"
              >
                Export
              </button>
            </div>
          </div>
          <p className="text-purple-200 text-sm mt-2">
            Last updated: {lastUpdated.toLocaleTimeString()}
          </p>
        </div>

        {/* Driver */}
        <div className="bg-white p-6 rounded-xl shadow-lg mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Fleet Driver</h2>
          {drivers.length === 0 ? (
            <p className="text-gray-500">No driver assigned yet.</p>
          ) : (
            <div className="p-4 border border-gray-200 rounded-lg">
              <div className="font-semibold text-gray-800">{drivers[0].name}</div>
              <div className="text-sm text-gray-500">{drivers[0].email}</div>
            </div>
          )}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Today's Distance</p>
                <p className="text-2xl font-bold text-gray-800">{analytics.daily?.totalDistance?.toFixed(1) || 0} km</p>
              </div>
              <FaRoute className="text-blue-500 text-3xl" />
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Today's Earnings</p>
                <p className="text-2xl font-bold text-gray-800 flex items-center">
                  <FaRupeeSign className="mr-1" />
                  {analytics.daily?.totalEarnings?.toFixed(2) || 0}
                </p>
              </div>
              <FaRupeeSign className="text-green-500 text-3xl" />
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-purple-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Today's Shifts</p>
                <p className="text-2xl font-bold text-gray-800">{analytics.daily?.shifts || 0}</p>
              </div>
              <FaCalendarDay className="text-purple-500 text-3xl" />
            </div>
          </div>
        </div>

        {/* Weekly Overview */}
        <div className="bg-white p-6 rounded-xl shadow-lg mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6 flex items-center">
            <FaCalendarWeek className="mr-2 text-indigo-500" />
            Weekly Performance
          </h2>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-medium text-gray-700 mb-4">Daily Distance (km)</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="distance" fill="#3B82F6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            
            <div>
              <h3 className="text-lg font-medium text-gray-700 mb-4">Daily Earnings (₹)</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip formatter={(value) => [`₹${value}`, 'Earnings']} />
                  <Line type="monotone" dataKey="earnings" stroke="#10B981" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Period Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <FaCalendarDay className="mr-2 text-blue-500" />
              Daily Summary
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Distance:</span>
                <span className="font-semibold">{analytics.daily?.totalDistance?.toFixed(1) || 0} km</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Earnings:</span>
                <span className="font-semibold flex items-center">
                  <FaRupeeSign className="mr-1" />
                  {analytics.daily?.totalEarnings?.toFixed(2) || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Shifts:</span>
                <span className="font-semibold">{analytics.daily?.shifts || 0}</span>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <FaCalendarWeek className="mr-2 text-green-500" />
              Weekly Summary
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Distance:</span>
                <span className="font-semibold">{analytics.weekly?.totalDistance?.toFixed(1) || 0} km</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Earnings:</span>
                <span className="font-semibold flex items-center">
                  <FaRupeeSign className="mr-1" />
                  {analytics.weekly?.totalEarnings?.toFixed(2) || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Shifts:</span>
                <span className="font-semibold">{analytics.weekly?.shifts || 0}</span>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <FaCalendarAlt className="mr-2 text-purple-500" />
              Monthly Summary
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Distance:</span>
                <span className="font-semibold">{analytics.monthly?.totalDistance?.toFixed(1) || 0} km</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Earnings:</span>
                <span className="font-semibold flex items-center">
                  <FaRupeeSign className="mr-1" />
                  {analytics.monthly?.totalEarnings?.toFixed(2) || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Shifts:</span>
                <span className="font-semibold">{analytics.monthly?.shifts || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OwnerDashboard;