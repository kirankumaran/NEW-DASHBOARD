import React, { useState, useEffect } from 'react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Download, Trash2, Plus, X, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, ZoomIn } from 'lucide-react';

export default function TradingJournal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [trades, setTrades] = useState([]);
  const [showAddTrade, setShowAddTrade] = useState(false);
  const [showImagePreview, setShowImagePreview] = useState(null);
  const [filterSymbol, setFilterSymbol] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showYearPicker, setShowYearPicker] = useState(false);
  const [tempDate, setTempDate] = useState({
    year: new Date().getFullYear(),
    month: new Date().getMonth(),
    day: new Date().getDate()
  });
  const [newTrade, setNewTrade] = useState({
    date: new Date().toISOString().split('T')[0],
    symbol: '',
    type: 'long',
    entry: '',
    exit: '',
    quantity: '',
    fees: '',
    image: ''
  });

  useEffect(() => {
    loadTrades();
  }, []);

  useEffect(() => {
    localStorage.setItem('tradingJournalTrades', JSON.stringify(trades));
  }, [trades]);

  const loadTrades = () => {
    try {
      const stored = localStorage.getItem('tradingJournalTrades');
      if (stored) {
        const loadedTrades = JSON.parse(stored);
        setTrades(loadedTrades.sort((a, b) => new Date(b.date) - new Date(a.date)));
      }
    } catch (error) {
      console.log('No existing trades found');
    }
  };

  const addTrade = () => {
    if (!newTrade.symbol || !newTrade.entry || !newTrade.exit || !newTrade.quantity) {
      alert('Please fill in all required fields');
      return;
    }

    const entryPrice = parseFloat(newTrade.entry);
    const exitPrice = parseFloat(newTrade.exit);
    const qty = parseFloat(newTrade.quantity);
    const fees = parseFloat(newTrade.fees || 0);
    
    const grossPnl = ((exitPrice - entryPrice) * qty) * (newTrade.type === 'short' ? -1 : 1);
    const netPnl = grossPnl - fees;
    const percentReturn = ((exitPrice - entryPrice) / entryPrice * 100) * (newTrade.type === 'short' ? -1 : 1);
    
    const trade = {
      ...newTrade,
      id: Date.now(),
      pnl: netPnl.toFixed(2),
      percentReturn: percentReturn.toFixed(2),
      timestamp: new Date().toISOString()
    };

    setTrades([trade, ...trades]);
    setNewTrade({
      date: new Date().toISOString().split('T')[0],
      symbol: '',
      type: 'long',
      entry: '',
      exit: '',
      quantity: '',
      fees: '',
      image: ''
    });
    setShowAddTrade(false);
  };

  const deleteTrade = (tradeId) => {
    if (window.confirm('Are you sure you want to delete this trade?')) {
      setTrades(trades.filter(t => t.id !== tradeId));
    }
  };

  const calculateStats = () => {
    const totalTrades = trades.length;
    const winningTrades = trades.filter(t => parseFloat(t.pnl) > 0);
    const losingTrades = trades.filter(t => parseFloat(t.pnl) < 0);
    const totalPnL = trades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
    const winRate = totalTrades > 0 ? (winningTrades.length / totalTrades * 100).toFixed(1) : '0';
    
    const totalWinAmount = winningTrades.reduce((sum, t) => sum + parseFloat(t.pnl), 0);
    const totalLossAmount = Math.abs(losingTrades.reduce((sum, t) => sum + parseFloat(t.pnl), 0));
    
    const avgWin = winningTrades.length > 0 ? (totalWinAmount / winningTrades.length).toFixed(2) : '0';
    const avgLoss = losingTrades.length > 0 ? (totalLossAmount / losingTrades.length).toFixed(2) : '0';
    
    const profitFactor = totalLossAmount > 0 ? (totalWinAmount / totalLossAmount).toFixed(2) : '0';
    const expectancy = totalTrades > 0 ? ((parseFloat(winRate) / 100 * parseFloat(avgWin)) - ((100 - parseFloat(winRate)) / 100 * parseFloat(avgLoss))).toFixed(2) : '0';

    return {
      totalTrades,
      winningTrades: winningTrades.length,
      losingTrades: losingTrades.length,
      totalPnL: totalPnL.toFixed(2),
      winRate,
      avgWin,
      avgLoss,
      profitFactor,
      expectancy
    };
  };

  const stats = calculateStats();
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const getDaysInMonth = (month, year) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (month, year) => {
    return new Date(year, month, 1).getDay();
  };

  const getWeekNumber = (date) => {
    const d = new Date(date);
    const firstDay = new Date(d.getFullYear(), d.getMonth(), 1);
    return Math.ceil((d.getDate() + firstDay.getDay()) / 7);
  };

  const getWeeklyPnL = () => {
    const weeks = {};
    const daysInMonth = getDaysInMonth(selectedMonth, selectedYear);
    
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const weekNum = getWeekNumber(dateStr);
      
      if (!weeks[weekNum]) {
        weeks[weekNum] = { pnl: 0, trades: 0 };
      }
      
      const dayTrades = trades.filter(t => t.date === dateStr);
      const dailyPnL = dayTrades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
      
      weeks[weekNum].pnl += dailyPnL;
      weeks[weekNum].trades += dayTrades.length;
    }
    
    return weeks;
  };

  const getCalendarData = () => {
    const daysInMonth = getDaysInMonth(selectedMonth, selectedYear);
    const firstDay = getFirstDayOfMonth(selectedMonth, selectedYear);
    const calendarData = [];
    
    for (let i = 0; i < firstDay; i++) {
      calendarData.push({ isEmpty: true });
    }
    
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayTrades = trades.filter(t => t.date === dateStr);
      const dailyPnL = dayTrades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
      const weekNum = getWeekNumber(dateStr);
      
      calendarData.push({
        day,
        date: dateStr,
        trades: dayTrades.length,
        pnl: dailyPnL,
        dayTrades,
        weekNum,
        isEmpty: false
      });
    }
    
    return calendarData;
  };

  const getMonthlyStats = () => {
    const monthlyData = {};
    trades.forEach(trade => {
      const date = new Date(trade.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = {
          month: monthNames[date.getMonth()],
          year: date.getFullYear(),
          totalPnL: 0,
          trades: 0,
          wins: 0,
          losses: 0
        };
      }
      
      monthlyData[monthKey].totalPnL += parseFloat(trade.pnl);
      monthlyData[monthKey].trades++;
      if (parseFloat(trade.pnl) > 0) monthlyData[monthKey].wins++;
      else if (parseFloat(trade.pnl) < 0) monthlyData[monthKey].losses++;
    });

    return Object.entries(monthlyData)
      .map(([key, data]) => ({
        monthKey: key,
        ...data,
        winRate: data.trades > 0 ? ((data.wins / data.trades) * 100).toFixed(1) : 0
      }))
      .sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  };

  const getYearlyStats = () => {
    const yearlyData = {};
    trades.forEach(trade => {
      const year = new Date(trade.date).getFullYear();
      
      if (!yearlyData[year]) {
        yearlyData[year] = { year, totalPnL: 0, trades: 0, wins: 0, losses: 0 };
      }
      
      yearlyData[year].totalPnL += parseFloat(trade.pnl);
      yearlyData[year].trades++;
      if (parseFloat(trade.pnl) > 0) yearlyData[year].wins++;
      else if (parseFloat(trade.pnl) < 0) yearlyData[year].losses++;
    });

    return Object.values(yearlyData)
      .map(data => ({
        ...data,
        winRate: data.trades > 0 ? ((data.wins / data.trades) * 100).toFixed(1) : 0
      }))
      .sort((a, b) => b.year - a.year);
  };

  const calendarData = getCalendarData();
  const weeklyPnL = getWeeklyPnL();
  const monthlyStats = getMonthlyStats();
  const yearlyStats = getYearlyStats();

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewTrade({...newTrade, image: reader.result});
      };
      reader.readAsDataURL(file);
    }
  };

  const cumulativePnLData = trades
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .reduce((acc, trade, idx) => {
      const prevTotal = idx > 0 ? acc[idx - 1].total : 0;
      acc.push({
        date: trade.date,
        total: prevTotal + parseFloat(trade.pnl)
      });
      return acc;
    }, []);

  const filteredTrades = trades.filter(t => {
    const matchesSymbol = !filterSymbol || t.symbol.toLowerCase().includes(filterSymbol.toLowerCase());
    const matchesType = filterType === 'all' || t.type === filterType;
    return matchesSymbol && matchesType;
  });

  const navigateMonth = (direction) => {
    if (direction === 'prev') {
      if (selectedMonth === 0) {
        setSelectedMonth(11);
        setSelectedYear(selectedYear - 1);
      } else {
        setSelectedMonth(selectedMonth - 1);
      }
    } else {
      if (selectedMonth === 11) {
        setSelectedMonth(0);
        setSelectedYear(selectedYear + 1);
      } else {
        setSelectedMonth(selectedMonth + 1);
      }
    }
  };

  const confirmDateSelection = () => {
    setSelectedMonth(tempDate.month);
    setSelectedYear(tempDate.year);
    setShowDatePicker(false);
    setShowYearPicker(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-500 to-blue-500 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-gray-50 to-white px-8 py-6 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Trading Journal</h1>
                <p className="text-gray-500 text-sm mt-1">Last updated: {new Date().toLocaleDateString()}</p>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setShowAddTrade(true)} className="px-6 py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-lg font-semibold transition shadow-lg">
                  + Add Trade
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white border-b border-gray-200 px-8">
            <div className="flex gap-6">
              {['dashboard', 'calendar', 'trades', 'reports'].map(tab => (
                <button key={tab} onClick={() => setActiveTab(tab)} className={`py-4 px-2 font-semibold border-b-2 transition capitalize ${activeTab === tab ? 'border-purple-600 text-purple-600' : 'border-transparent text-gray-600 hover:text-gray-900'}`}>
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="p-8">
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-6">
                    <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition">
                      <p className="text-gray-500 text-sm font-medium">Net P&L</p>
                      <div className="flex items-baseline gap-2 mt-2">
                        <p className={`text-4xl font-bold ${parseFloat(stats.totalPnL) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          ${parseFloat(stats.totalPnL).toLocaleString()}
                        </p>
                        <span className={`text-sm font-semibold ${parseFloat(stats.totalPnL) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {parseFloat(stats.totalPnL) >= 0 ? '↑' : '↓'} {stats.winRate}%
                        </span>
                      </div>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition">
                      <p className="text-gray-500 text-sm font-medium">Trade Expectancy</p>
                      <p className="text-4xl font-bold text-gray-900 mt-2">${stats.expectancy}</p>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition">
                      <p className="text-gray-500 text-sm font-medium mb-4">Avg Win/Loss trade</p>
                      <div className="flex items-center gap-3 mb-3">
                        <div className="flex-1 bg-gray-200 rounded-full h-3">
                          <div className="bg-gradient-to-r from-green-500 to-green-600 h-full rounded-full" style={{width: `${stats.winRate}%`}} />
                        </div>
                        <span className="text-sm font-semibold text-gray-600">{stats.winRate}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-lg font-bold text-green-600">+${stats.avgWin}</span>
                        <span className="text-lg font-bold text-red-600">-${stats.avgLoss}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition">
                      <p className="text-gray-500 text-sm font-medium mb-3">Profit Factor</p>
                      <div className="flex items-center gap-6">
                        <p className="text-4xl font-bold text-gray-900">{stats.profitFactor}</p>
                        <div className="relative w-20 h-20">
                          <svg className="transform -rotate-90 w-20 h-20">
                            <circle cx="40" cy="40" r="32" stroke="#f0f0f0" strokeWidth="8" fill="none" />
                            <circle cx="40" cy="40" r="32" stroke="#10b981" strokeWidth="8" fill="none" strokeDasharray={`${stats.winRate * 2} 200`} strokeLinecap="round" />
                          </svg>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-sm font-bold text-gray-700">{stats.winRate}%</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition">
                      <p className="text-gray-500 text-sm font-medium mb-4">Trade Statistics</p>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600 text-sm">Total Trades</span>
                          <span className="text-lg font-bold text-gray-900">{stats.totalTrades}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600 text-sm">Winning Trades</span>
                          <span className="text-lg font-bold text-green-600">{stats.winningTrades}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600 text-sm">Losing Trades</span>
                          <span className="text-lg font-bold text-red-600">{stats.losingTrades}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-2xl p-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Net Cumulative P&L</h3>
                  {trades.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <AreaChart data={cumulativePnLData}>
                        <defs>
                          <linearGradient id="colorPnl2" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="date" stroke="#9ca3af" style={{fontSize: '12px'}} />
                        <YAxis stroke="#9ca3af" style={{fontSize: '12px'}} />
                        <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '12px' }} />
                        <Area type="monotone" dataKey="total" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorPnl2)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-64 flex items-center justify-center text-gray-400">
                      No trades yet. Click "Add Trade" to get started!
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'calendar' && (
              <div className="grid grid-cols-3 gap-6">
                <div className="col-span-2 space-y-6">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-4">
                      <button onClick={() => navigateMonth('prev')} className="p-2 hover:bg-gray-100 rounded-lg transition">
                        <ChevronLeft size={20} />
                      </button>
                      <button onClick={() => setShowDatePicker(!showDatePicker)} className="text-2xl font-bold text-gray-900 hover:text-purple-600 transition">
                        {monthNames[selectedMonth]} {selectedYear}
                      </button>
                      <button onClick={() => navigateMonth('next')} className="p-2 hover:bg-gray-100 rounded-lg transition">
                        <ChevronRight size={20} />
                      </button>
                    </div>
                  </div>

                  <div className="bg-white border border-gray-200 rounded-2xl p-6">
                    <div className="grid grid-cols-7 gap-2 mb-4">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} className="text-center font-semibold text-gray-600 text-sm py-2">
                          {day}
                        </div>
                      ))}
                    </div>
                    
                    <div className="grid grid-cols-7 gap-2">
                      {calendarData.map((day, idx) => (
                        <div key={idx} className={`aspect-square rounded-xl p-3 transition-all ${
                          day.isEmpty 
                            ? '' 
                            : day.trades === 0 
                              ? 'bg-gray-50 hover:bg-gray-100 border border-gray-200' 
                              : day.pnl > 0 
                                ? 'bg-gradient-to-br from-emerald-50 to-green-100 hover:from-emerald-100 hover:to-green-200 border-2 border-green-300 cursor-pointer shadow-sm' 
                                : 'bg-gradient-to-br from-red-50 to-pink-100 hover:from-red-100 hover:to-pink-200 border-2 border-red-300 cursor-pointer shadow-sm'
                        }`}>
                          {!day.isEmpty && (
                            <div className="h-full flex flex-col">
                              <div className="text-gray-700 font-semibold text-sm mb-2">{day.day}</div>
                              {day.trades > 0 && (
                                <div className="flex-1 flex flex-col justify-end">
                                  <div>
                                    <div className={`text-lg font-bold ${day.pnl >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                                      ${day.pnl.toFixed(0)}
                                    </div>
                                    <div className="text-xs text-gray-600 mt-1">
                                      {day.trades} trade{day.trades > 1 ? 's' : ''}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="bg-white border border-gray-200 rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Weekly P&L</h3>
                    <div className="space-y-3">
                      {Object.entries(weeklyPnL).map(([week, data]) => (
                        <div key={week} className={`p-4 rounded-lg ${data.pnl >= 0 ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                          <div className="flex justify-between items-center">
                            <div>
                              <div className="font-semibold text-gray-900">Week {week}</div>
                              <div className="text-xs text-gray-600">{data.trades} trades</div>
                            </div>
                            <div className={`text-xl font-bold ${data.pnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {data.pnl >= 0 ? '+' : ''}${data.pnl.toFixed(2)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-gray-200 rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Month Summary</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total P&L</span>
                        <span className={`font-bold ${calendarData.reduce((sum, d) => d.isEmpty ? sum : sum + d.pnl, 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          ${calendarData.reduce((sum, d) => d.isEmpty ? sum : sum + d.pnl, 0).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Trading Days</span>
                        <span className="font-bold text-gray-900">
                          {calendarData.filter(d => !d.isEmpty && d.trades > 0).length}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'trades' && (
              <div className="space-y-4">
                <div className="flex gap-3">
                  <input type="text" placeholder="Search symbol..." value={filterSymbol} onChange={(e) => setFilterSymbol(e.target.value)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg" />
                  <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg">
                    <option value="all">All Types</option>
                    <option value="long">Long Only</option>
                    <option value="short">Short Only</option>
                  </select>
                </div>

                <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200">
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Image</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Date</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Symbol</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Status</th>
                        <th className="px-6 py-4 text-right text-sm font-semibold text-gray-600">Entry</th>
                        <th className="px-6 py-4 text-right text-sm font-semibold text-gray-600">Exit</th>
                        <th className="px-6 py-4 text-right text-sm font-semibold text-gray-600">P&L</th>
                        <th className="px-6 py-4 text-center text-sm font-semibold text-gray-600">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTrades.length === 0 ? (
                        <tr><td colSpan="8" className="px-6 py-12 text-center text-gray-400">No trades found</td></tr>
                      ) : filteredTrades.map((trade) => (
                        <tr key={trade.id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                          <td className="px-6 py-4">
                            {trade.image ? (
                              <button onClick={() => setShowImagePreview(trade.image)} className="relative group">
                                <img src={trade.image} alt="Trade" className="w-16 h-16 object-cover rounded-lg" />
                                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 rounded-lg transition flex items-center justify-center">
                                  <ZoomIn className="text-white opacity-0 group-hover:opacity-100 transition" size={20} />
                                </div>
                              </button>
                            ) : (
                              <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
                                <span className="text-gray-400 text-xs">No image</span>
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">{trade.date}</td>
                          <td className="px-6 py-4 text-sm font-semibold text-gray-900">{trade.symbol}</td>
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${parseFloat(trade.pnl) >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                              {parseFloat(trade.pnl) >= 0 ? 'WIN' : 'LOSS'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right text-sm text-gray-600">${parseFloat(trade.entry).toFixed(2)}</td>
                          <td className="px-6 py-4 text-right text-sm text-gray-600">${parseFloat(trade.exit).toFixed(2)}</td>
                          <td className="px-6 py-4 text-right">
                            <span className={`text-lg font-bold ${parseFloat(trade.pnl) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {parseFloat(trade.pnl) >= 0 ? '+' : ''}${trade.pnl}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <button onClick={() => deleteTrade(trade.id)} className="text-red-500 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition">
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'reports' && (
              <div className="space-y-6">
                <div className="bg-white border border-gray-200 rounded-2xl p-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Monthly Performance</h2>
                  {monthlyStats.length > 0 ? (
                    <div className="space-y-4">
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={monthlyStats}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                          <XAxis dataKey="month" stroke="#9ca3af" style={{fontSize: '12px'}} />
                          <YAxis stroke="#9ca3af" style={{fontSize: '12px'}} />
                          <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '12px' }} />
                          <Bar dataKey="totalPnL" fill="#10b981" radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                      
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="bg-gray-50 border-b border-gray-200">
                              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Period</th>
                              <th className="px-6 py-4 text-center text-sm font-semibold text-gray-600">Trades</th>
                              <th className="px-6 py-4 text-center text-sm font-semibold text-gray-600">Win Rate</th>
                              <th className="px-6 py-4 text-right text-sm font-semibold text-gray-600">Total P&L</th>
                            </tr>
                          </thead>
                          <tbody>
                            {monthlyStats.map((stat, idx) => (
                              <tr key={stat.monthKey} className={`border-b border-gray-100 hover:bg-gray-50 transition ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                                <td className="px-6 py-4">
                                  <div className="font-bold text-gray-900">{stat.month} {stat.year}</div>
                                </td>
                                <td className="px-6 py-4 text-center">
                                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 text-blue-700 font-bold">
                                    {stat.trades}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-center">
                                  <div className="flex flex-col items-center">
                                    <span className="font-bold text-gray-900">{stat.winRate}%</span>
                                    <div className="w-24 bg-gray-200 rounded-full h-2 mt-1">
                                      <div className="bg-green-600 h-full rounded-full" style={{width: `${stat.winRate}%`}} />
                                    </div>
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-right">
                                  <span className={`text-xl font-bold ${stat.totalPnL >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                    {stat.totalPnL >= 0 ? '+' : ''}${stat.totalPnL.toFixed(2)}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-gray-400">No monthly data available</div>
                  )}
                </div>

                <div className="bg-white border border-gray-200 rounded-2xl p-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Yearly Performance</h2>
                  {yearlyStats.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {yearlyStats.map((stat) => (
                        <div key={stat.year} className="bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition">
                          <div className="flex justify-between items-start mb-4">
                            <h3 className="text-3xl font-bold text-gray-900">{stat.year}</h3>
                            <div className={`text-2xl font-bold ${stat.totalPnL >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {stat.totalPnL >= 0 ? '+' : ''}${stat.totalPnL.toFixed(0)}
                            </div>
                          </div>
                          <div className="space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="text-gray-600 text-sm">Total Trades</span>
                              <span className="font-bold text-gray-900">{stat.trades}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-gray-600 text-sm">Win Rate</span>
                              <span className="font-bold text-blue-600">{stat.winRate}%</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-gray-600 text-sm">Wins / Losses</span>
                              <span className="font-bold text-gray-900">{stat.wins}W / {stat.losses}L</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-gray-400">No yearly data available</div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Date Picker Modal */}
      {showDatePicker && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl shadow-2xl w-96">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <button onClick={() => setTempDate({...tempDate, month: tempDate.month === 0 ? 11 : tempDate.month - 1, year: tempDate.month === 0 ? tempDate.year - 1 : tempDate.year})} className="p-2 hover:bg-gray-100 rounded-lg">
                  <ChevronLeft size={20} />
                </button>
                <button onClick={() => setShowYearPicker(!showYearPicker)} className="text-xl font-bold text-gray-900 hover:text-purple-600">
                  {monthNames[tempDate.month]} {tempDate.year}
                </button>
                <button onClick={() => setTempDate({...tempDate, month: tempDate.month === 11 ? 0 : tempDate.month + 1, year: tempDate.month === 11 ? tempDate.year + 1 : tempDate.year})} className="p-2 hover:bg-gray-100 rounded-lg">
                  <ChevronRight size={20} />
                </button>
              </div>

              {showYearPicker ? (
                <div className="grid grid-cols-3 gap-2 h-64 overflow-y-auto">
                  {Array.from({length: 10}, (_, i) => new Date().getFullYear() - 5 + i).map(year => (
                    <button key={year} onClick={() => {setTempDate({...tempDate, year}); setShowYearPicker(false);}} className={`py-3 rounded-lg font-semibold transition ${tempDate.year === year ? 'bg-blue-600 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`}>
                      {year}
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-7 gap-1 mb-2">
                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => (
                      <div key={day} className="text-center text-xs font-semibold text-gray-600 py-2">{day}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {Array.from({length: getFirstDayOfMonth(tempDate.month, tempDate.year)}).map((_, i) => (
                      <div key={`empty-${i}`} />
                    ))}
                    {Array.from({length: getDaysInMonth(tempDate.month, tempDate.year)}, (_, i) => i + 1).map(day => (
                      <button key={day} onClick={() => setTempDate({...tempDate, day})} className={`py-2 rounded-lg text-sm font-semibold transition ${tempDate.day === day ? 'bg-blue-600 text-white' : 'hover:bg-gray-100 text-gray-700'}`}>
                        {day}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <div className="flex gap-3 mt-6">
                <button onClick={() => setShowDatePicker(false)} className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition">
                  Cancel
                </button>
                <button onClick={confirmDateSelection} className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition">
                  OK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Preview Modal */}
      {showImagePreview && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center p-4 z-50" onClick={() => setShowImagePreview(null)}>
          <div className="max-w-4xl max-h-[90vh] relative">
            <button onClick={() => setShowImagePreview(null)} className="absolute -top-12 right-0 text-white hover:text-gray-300 transition">
              <X size={32} />
            </button>
            <img src={showImagePreview} alt="Trade Preview" className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl" />
          </div>
        </div>
      )}

      {/* Add Trade Modal */}
      {showAddTrade && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-8 py-6 border-b border-gray-200 rounded-t-3xl z-10">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">Add New Trade</h2>
                <button onClick={() => setShowAddTrade(false)} className="text-gray-400 hover:text-gray-600 p-2 hover:bg-gray-100 rounded-lg transition">
                  <X size={24} />
                </button>
              </div>
            </div>
            
            <div className="p-8 space-y-5">
              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Date</label>
                  <input type="date" value={newTrade.date} onChange={(e) => setNewTrade({...newTrade, date: e.target.value})} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Symbol</label>
                  <input type="text" placeholder="AAPL" value={newTrade.symbol} onChange={(e) => setNewTrade({...newTrade, symbol: e.target.value.toUpperCase()})} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Type</label>
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" onClick={() => setNewTrade({...newTrade, type: 'long'})} className={`py-3 rounded-xl font-semibold transition ${newTrade.type === 'long' ? 'bg-green-600 text-white shadow-lg' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>Long</button>
                  <button type="button" onClick={() => setNewTrade({...newTrade, type: 'short'})} className={`py-3 rounded-xl font-semibold transition ${newTrade.type === 'short' ? 'bg-red-600 text-white shadow-lg' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>Short</button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Entry Price</label>
                  <input type="number" step="0.01" placeholder="0.00" value={newTrade.entry} onChange={(e) => setNewTrade({...newTrade, entry: e.target.value})} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Exit Price</label>
                  <input type="number" step="0.01" placeholder="0.00" value={newTrade.exit} onChange={(e) => setNewTrade({...newTrade, exit: e.target.value})} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Quantity</label>
                  <input type="number" placeholder="100" value={newTrade.quantity} onChange={(e) => setNewTrade({...newTrade, quantity: e.target.value})} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Fees (optional)</label>
                <input type="number" step="0.01" placeholder="0.00" value={newTrade.fees} onChange={(e) => setNewTrade({...newTrade, fees: e.target.value})} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent" />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Trade Screenshot (optional)</label>
                <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-purple-500 transition cursor-pointer">
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" id="imageUpload" />
                  <label htmlFor="imageUpload" className="cursor-pointer">
                    {newTrade.image ? (
                      <div className="space-y-3">
                        <img src={newTrade.image} alt="Trade preview" className="max-h-40 mx-auto rounded-xl shadow-md" />
                        <p className="text-sm text-green-600 font-semibold">✓ Image uploaded successfully</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="w-16 h-16 mx-auto bg-purple-100 rounded-full flex items-center justify-center">
                          <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-700">Upload trade screenshot</p>
                          <p className="text-xs text-gray-500 mt-1">Click to browse</p>
                        </div>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button onClick={addTrade} className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white py-3 rounded-xl font-semibold shadow-lg transition transform hover:scale-[1.02]">
                  Add Trade
                </button>
                <button onClick={() => setShowAddTrade(false)} className="px-8 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-xl font-semibold transition">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}