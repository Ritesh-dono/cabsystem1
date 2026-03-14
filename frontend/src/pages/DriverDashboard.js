import React, { useState, useEffect } from 'react';
import api from '../api';
import { FaPlay, FaPlus, FaStop, FaRoute, FaRupeeSign, FaCalendarAlt, FaMapMarkerAlt } from 'react-icons/fa';

const DriverDashboard = () => {
  const [shifts, setShifts] = useState([]);
  const [currentShift, setCurrentShift] = useState(null);
  const [distance, setDistance] = useState('');

  useEffect(() => {
    fetchShifts();
  }, []);

  const fetchShifts = async () => {
    try {
      const res = await api.get('/api/shifts');
      setShifts(res.data);
      const active = res.data.find(s => s.status === 'active');
      setCurrentShift(active);
    } catch (err) {
      console.error('Error fetching shifts:', err);
    }
  };

  const startShift = async () => {
    try {
      const res = await api.post('/api/shifts/start');
      setCurrentShift(res.data);
      fetchShifts();
    } catch (err) {
      alert('Error starting shift');
    }
  };

  const addPickup = async () => {
    if (!currentShift || !distance) return;
    try {
      await api.post(`/api/shifts/${currentShift._id}/pickup`, { distance: parseFloat(distance) });
      setDistance('');
      fetchShifts();
    } catch (err) {
      alert('Error adding pickup');
    }
  };

  const endShift = async () => {
    if (!currentShift) return;
    try {
      const response = await api.put(`/api/shifts/${currentShift._id}/end`);
      console.log('End shift response:', response.data);
      setCurrentShift(null);
      fetchShifts();
    } catch (err) {
      alert('Error ending shift');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-gradient-to-r from-green-600 to-blue-600 text-white p-6 rounded-xl mb-6 shadow-lg">
          <h1 className="text-3xl font-bold mb-2">Driver Dashboard</h1>
          <p className="text-green-100">Track your rides and earnings</p>
        </div>

        {!currentShift ? (
          <div className="bg-white p-8 rounded-xl shadow-lg text-center">
            <FaPlay className="text-6xl text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-semibold text-gray-800 mb-4">Ready to Start Your Shift?</h2>
            <p className="text-gray-600 mb-6">Begin tracking your pickups and earnings for the day.</p>
            <button 
              onClick={startShift} 
              className="bg-gradient-to-r from-green-500 to-green-600 text-white px-8 py-3 rounded-lg font-semibold hover:from-green-600 hover:to-green-700 transition-all duration-300 shadow-lg"
            >
              <FaPlay className="inline mr-2" />
              Start Shift
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <div className="bg-white p-6 rounded-xl shadow-lg">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                <FaRoute className="mr-2 text-blue-500" />
                Current Shift
              </h2>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                  <span className="text-gray-600">One-way Distance:</span>
                  <span className="font-semibold text-blue-600">{currentShift.totalDistance.toFixed(1)} km</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                  <span className="text-gray-600">Return Distance:</span>
                  <span className="font-semibold text-green-600">{currentShift.returnDistance.toFixed(1)} km</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-yellow-50 rounded-lg">
                  <span className="text-gray-600">Earnings:</span>
                  <span className="font-semibold text-yellow-600 flex items-center">
                    <FaRupeeSign className="mr-1" />
                    {currentShift.earnings.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-lg">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                <FaPlus className="mr-2 text-green-500" />
                Add Pickup
              </h2>
              <div className="space-y-4">
                <div className="relative">
                  <FaMapMarkerAlt className="absolute left-3 top-3 text-gray-400" />
                  <input
                    type="number"
                    placeholder="Distance in km"
                    value={distance}
                    onChange={(e) => setDistance(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                    step="0.1"
                  />
                </div>
                <button 
                  onClick={addPickup} 
                  className="w-full bg-gradient-to-r from-green-500 to-green-600 text-white py-3 rounded-lg font-semibold hover:from-green-600 hover:to-green-700 transition-all duration-300 shadow-lg"
                >
                  <FaPlus className="inline mr-2" />
                  Add Pickup
                </button>
                <button 
                  onClick={endShift} 
                  className="w-full bg-gradient-to-r from-red-500 to-red-600 text-white py-3 rounded-lg font-semibold hover:from-red-600 hover:to-red-700 transition-all duration-300 shadow-lg"
                >
                  <FaStop className="inline mr-2" />
                  End Shift
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white p-6 rounded-xl shadow-lg">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6 flex items-center">
            <FaCalendarAlt className="mr-2 text-purple-500" />
            Shift History
          </h2>
          {shifts.filter(s => s.status === 'completed').length === 0 ? (
            <p className="text-gray-500 text-center py-8">No completed shifts yet</p>
          ) : (
            <div className="space-y-4">
              {shifts.filter(s => s.status === 'completed').map(shift => {
                const startTime = shift.startTime ? new Date(shift.startTime) : new Date(shift.createdAt);
                const endTime = shift.endTime ? new Date(shift.endTime) : null;
                let hoursWorked = 'N/A';
                if (endTime && startTime && !isNaN(startTime.getTime()) && !isNaN(endTime.getTime())) {
                  const diffMs = endTime - startTime;
                  hoursWorked = (diffMs / (1000 * 60 * 60)).toFixed(1);
                }
                
                return (
                  <div key={shift._id} className="border border-gray-200 p-4 rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <span className="font-medium text-gray-800">
                          {new Date(shift.date).toLocaleDateString('en-IN', { 
                            weekday: 'long', 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric' 
                          })}
                        </span>
                        <div className="text-sm text-gray-500 mt-1">
                          {startTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} - 
                          {endTime ? endTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Ongoing'}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-sm text-gray-500">
                          {shift.pickups.length} pickups
                        </span>
                        <div className="text-sm font-medium text-blue-600">
                          {hoursWorked} hours
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div className="text-center">
                        <div className="text-blue-600 font-semibold">{shift.returnDistance.toFixed(1)} km</div>
                        <div className="text-gray-500">Distance</div>
                      </div>
                      <div className="text-center">
                        <div className="text-green-600 font-semibold">{shift.pickups.length}</div>
                        <div className="text-gray-500">Pickups</div>
                      </div>
                      <div className="text-center">
                        <div className="text-yellow-600 font-semibold flex items-center justify-center">
                          <FaRupeeSign className="mr-1" />
                          {shift.earnings.toFixed(2)}
                        </div>
                        <div className="text-gray-500">Earnings</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DriverDashboard;