import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  ArrowLeft, 
  Users, 
  IndianRupee, 
  Briefcase, 
  TrendingUp, 
  Globe,
  Calendar,
  Activity
} from "lucide-react";
import axios from "axios";
import { toast } from "sonner";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const COLORS = ['#10b981', '#14b8a6', '#06b6d4', '#0ea5e9'];

const DashboardPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [language, setLanguage] = useState("hi");
  const [selectedDistrict, setSelectedDistrict] = useState(location.state?.district || "");
  const [selectedYear, setSelectedYear] = useState("2024-25");
  const [performanceData, setPerformanceData] = useState(null);
  const [historicalData, setHistoricalData] = useState([]);
  const [stateAverage, setStateAverage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [districts, setDistricts] = useState([]);
  const [compareDistrict, setCompareDistrict] = useState("");
  const [comparisonData, setComparisonData] = useState(null);

  const content = {
    hi: {
      title: "जिला प्रदर्शन डैशबोर्ड",
      back: "वापस जाएं",
      selectYear: "वर्ष चुनें",
      overview: "सारांश",
      households: "कुल परिवार",
      personDays: "व्यक्ति-दिवस उत्पन्न",
      expenditure: "कुल व्यय (करोड़ ₹)",
      avgWage: "औसत मजदूरी दर (₹)",
      worksCompleted: "पूर्ण कार्य",
      worksOngoing: "चालू कार्य",
      employment: "रोजगार प्रदान",
      yearlyTrend: "वार्षिक रुझान",
      workDistribution: "कार्य वितरण",
      compareWith: "तुलना करें",
      stateAvg: "राज्य औसत",
      performance: "प्रदर्शन",
      good: "अच्छा",
      average: "औसत",
      needsImprovement: "सुधार की आवश्यकता",
      lastUpdated: "अंतिम अपडेट"
    },
    en: {
      title: "District Performance Dashboard",
      back: "Go Back",
      selectYear: "Select Year",
      overview: "Overview",
      households: "Total Households",
      personDays: "Person-Days Generated",
      expenditure: "Total Expenditure (Cr ₹)",
      avgWage: "Avg Wage Rate (₹)",
      worksCompleted: "Works Completed",
      worksOngoing: "Works Ongoing",
      employment: "Employment Provided",
      yearlyTrend: "Yearly Trend",
      workDistribution: "Work Distribution",
      compareWith: "Compare With",
      stateAvg: "State Average",
      performance: "Performance",
      good: "Good",
      average: "Average",
      needsImprovement: "Needs Improvement",
      lastUpdated: "Last Updated"
    }
  };

  const t = content[language];

  useEffect(() => {
    fetchDistricts();
  }, []);

  useEffect(() => {
    if (selectedDistrict) {
      fetchPerformanceData();
      fetchHistoricalData();
      fetchStateAverage();
    }
  }, [selectedDistrict, selectedYear]);

  const fetchDistricts = async () => {
    try {
      const response = await axios.get(`${API}/districts`);
      setDistricts(response.data);
    } catch (error) {
      console.error("Error fetching districts:", error);
    }
  };

  const fetchPerformanceData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/performance/${selectedDistrict}/${selectedYear}`);
      setPerformanceData(response.data);
    } catch (error) {
      console.error("Error fetching performance data:", error);
      toast.error(language === 'hi' ? 'डेटा लोड नहीं हो सका' : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const fetchHistoricalData = async () => {
    try {
      const response = await axios.get(`${API}/performance/${selectedDistrict}`);
      setHistoricalData(response.data);
    } catch (error) {
      console.error("Error fetching historical data:", error);
    }
  };

  const fetchStateAverage = async () => {
    try {
      const response = await axios.get(`${API}/state-average/${selectedYear}`);
      setStateAverage(response.data);
    } catch (error) {
      console.error("Error fetching state average:", error);
    }
  };

  const handleCompare = async () => {
    if (!compareDistrict) {
      toast.error(language === 'hi' ? 'तुलना के लिए जिला चुनें' : 'Select a district to compare');
      return;
    }

    try {
      const response = await axios.post(`${API}/compare`, {
        district1: selectedDistrict,
        district2: compareDistrict,
        year: selectedYear
      });
      setComparisonData(response.data);
      toast.success(language === 'hi' ? 'तुलना तैयार है' : 'Comparison ready');
    } catch (error) {
      console.error("Error comparing districts:", error);
      toast.error(language === 'hi' ? 'तुलना नहीं की जा सकी' : 'Failed to compare');
    }
  };

  const getPerformanceStatus = (value, avgValue) => {
    if (!avgValue) return t.average;
    const ratio = value / avgValue;
    if (ratio >= 1.1) return t.good;
    if (ratio >= 0.9) return t.average;
    return t.needsImprovement;
  };

  const getStatusColor = (status) => {
    if (status === t.good) return 'text-emerald-600 bg-emerald-50';
    if (status === t.average) return 'text-yellow-600 bg-yellow-50';
    return 'text-orange-600 bg-orange-50';
  };

  if (!selectedDistrict) {
    navigate('/');
    return null;
  }

  if (loading || !performanceData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 flex items-center justify-center">
        <div className="text-center">
          <Activity className="w-12 h-12 animate-spin text-emerald-600 mx-auto mb-4" />
          <p className={`text-gray-600 ${language === 'hi' ? 'hindi-text' : ''}`}>
            {language === 'hi' ? 'लोड हो रहा है...' : 'Loading...'}
          </p>
        </div>
      </div>
    );
  }

  const chartData = historicalData.map(d => ({
    year: d.year,
    households: d.total_households,
    personDays: d.person_days_generated / 100000,
    expenditure: d.total_expenditure,
    wage: d.average_wage_rate
  }));

  const pieData = [
    { name: language === 'hi' ? 'पूर्ण' : 'Completed', value: performanceData.works_completed || 0 },
    { name: language === 'hi' ? 'चालू' : 'Ongoing', value: performanceData.works_ongoing || 0 }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50">
      {/* Header */}
      <div className="bg-white border-b border-emerald-100 sticky top-0 z-40 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Button
                data-testid="back-btn"
                onClick={() => navigate('/')}
                variant="ghost"
                className="hover:bg-emerald-50"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                {t.back}
              </Button>
              <div>
                <h1 className={`text-xl sm:text-2xl font-bold text-gray-800 ${language === 'hi' ? 'hindi-text' : ''}`}>
                  {selectedDistrict}
                </h1>
                <p className="text-sm text-gray-500">{t.title}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger data-testid="year-selector" className="w-32">
                  <Calendar className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2024-25">2024-25</SelectItem>
                  <SelectItem value="2023-24">2023-24</SelectItem>
                  <SelectItem value="2022-23">2022-23</SelectItem>
                </SelectContent>
              </Select>
              
              <Button
                data-testid="language-toggle-dashboard"
                onClick={() => setLanguage(language === 'hi' ? 'en' : 'hi')}
                variant="outline"
                className="border-emerald-200 hover:bg-emerald-50"
              >
                <Globe className="w-4 h-4 mr-2" />
                {language === 'hi' ? 'English' : 'हिंदी'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        {/* Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
            {
              icon: Users,
              title: t.households,
              value: (performanceData.total_households || 0).toLocaleString('en-IN'),
              bgColor: 'bg-emerald-50',
              iconColor: 'text-emerald-600',
              testId: 'card-households'
            },
            {
              icon: Activity,
              title: t.personDays,
              value: ((performanceData.person_days_generated || 0) / 100000).toFixed(1) + 'L',
              bgColor: 'bg-teal-50',
              iconColor: 'text-teal-600',
              testId: 'card-person-days'
            },
            {
              icon: IndianRupee,
              title: t.expenditure,
              value: '₹' + (performanceData.total_expenditure || 0).toFixed(2),
              bgColor: 'bg-cyan-50',
              iconColor: 'text-cyan-600',
              testId: 'card-expenditure'
            },
            {
              icon: Briefcase,
              title: t.avgWage,
              value: '₹' + (performanceData.average_wage_rate || 0).toFixed(0),
              bgColor: 'bg-green-50',
              iconColor: 'text-green-600',
              testId: 'card-wage'
            }
          ].map((card, idx) => (
            <Card key={idx} data-testid={card.testId} className="border-gray-200 hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className={`text-sm text-gray-600 mb-2 ${language === 'hi' ? 'hindi-text' : ''}`}>
                      {card.title}
                    </p>
                    <p className="text-2xl font-bold text-gray-800">
                      {card.value}
                    </p>
                  </div>
                  <div className={`w-12 h-12 rounded-lg ${card.bgColor} flex items-center justify-center`}>
                    <card.icon className={`w-6 h-6 ${card.iconColor}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Works and Employment */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="border-gray-200">
            <CardContent className="p-6">
              <p className={`text-sm text-gray-600 mb-2 ${language === 'hi' ? 'hindi-text' : ''}`}>
                {t.worksCompleted}
              </p>
              <p className="text-3xl font-bold text-emerald-600">
                {(performanceData.works_completed || 0).toLocaleString('en-IN')}
              </p>
            </CardContent>
          </Card>
          
          <Card className="border-gray-200">
            <CardContent className="p-6">
              <p className={`text-sm text-gray-600 mb-2 ${language === 'hi' ? 'hindi-text' : ''}`}>
                {t.worksOngoing}
              </p>
              <p className="text-3xl font-bold text-teal-600">
                {(performanceData.works_ongoing || 0).toLocaleString('en-IN')}
              </p>
            </CardContent>
          </Card>
          
          <Card className="border-gray-200">
            <CardContent className="p-6">
              <p className={`text-sm text-gray-600 mb-2 ${language === 'hi' ? 'hindi-text' : ''}`}>
                {t.employment}
              </p>
              <p className="text-3xl font-bold text-cyan-600">
                {((performanceData.employment_provided || 0) / 1000).toFixed(0)}K
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Bar Chart - Yearly Trend */}
          <Card className="border-gray-200">
            <CardHeader>
              <CardTitle className={language === 'hi' ? 'hindi-text' : ''}>
                {t.yearlyTrend}
              </CardTitle>
            </CardHeader>
            <CardContent className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={chartData}
                  margin={{ top: 10, right: 10, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#d1d5db" />
                  <XAxis 
                    dataKey="year" 
                    tick={{ fill: '#6b7280', fontSize: 12 }}
                    axisLine={{ stroke: '#9ca3af' }}
                  />
                  <YAxis 
                    tick={{ fill: '#6b7280', fontSize: 12 }}
                    axisLine={{ stroke: '#9ca3af' }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#ffffff', 
                      border: '1px solid #e5e7eb',
                      borderRadius: '6px',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}
                  />
                  <Legend 
                    wrapperStyle={{ paddingTop: '10px' }}
                    iconType="square"
                  />
                  <Bar 
                    dataKey="personDays" 
                    fill="#10b981" 
                    name={language === 'hi' ? 'व्यक्ति-दिवस (L)' : 'Person-Days (L)'} 
                    radius={[6, 6, 0, 0]}
                    maxBarSize={60}
                  />
                  <Bar 
                    dataKey="expenditure" 
                    fill="#14b8a6" 
                    name={language === 'hi' ? 'व्यय (करोड़)' : 'Expenditure (Cr)'} 
                    radius={[6, 6, 0, 0]}
                    maxBarSize={60}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Pie Chart - Work Distribution */}
          <Card className="border-gray-200">
            <CardHeader>
              <CardTitle className={language === 'hi' ? 'hindi-text' : ''}>
                {t.workDistribution}
              </CardTitle>
            </CardHeader>
            <CardContent className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="45%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={COLORS[index % COLORS.length]} 
                      />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#ffffff', 
                      border: '1px solid #e5e7eb',
                      borderRadius: '6px',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}
                  />
                  <Legend 
                    verticalAlign="bottom"
                    height={36}
                  />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Comparison Section */}
        <Card className="border-gray-200 mb-8">
          <CardHeader>
            <CardTitle className={language === 'hi' ? 'hindi-text' : ''}>
              {t.compareWith}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4">
              <Select value={compareDistrict} onValueChange={setCompareDistrict}>
                <SelectTrigger data-testid="compare-district-selector" className="flex-1">
                  <SelectValue placeholder={language === 'hi' ? 'जिला चुनें...' : 'Select district...'} />
                </SelectTrigger>
                <SelectContent>
                  {districts.filter(d => d.name !== selectedDistrict).map((district) => (
                    <SelectItem key={district.name} value={district.name}>
                      {district.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Button
                data-testid="compare-btn"
                onClick={handleCompare}
                className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
              >
                <TrendingUp className="w-4 h-4 mr-2" />
                {t.compareWith}
              </Button>
            </div>

            {comparisonData && (
              <div data-testid="comparison-results" className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                  <h4 className="font-semibold text-emerald-800 mb-3">{selectedDistrict}</h4>
                  <div className="space-y-2 text-sm">
                    <p>{t.households}: {(comparisonData.district1.total_households || 0).toLocaleString('en-IN')}</p>
                    <p>{t.personDays}: {((comparisonData.district1.person_days_generated || 0) / 100000).toFixed(1)}L</p>
                    <p>{t.expenditure}: ₹{(comparisonData.district1.total_expenditure || 0).toFixed(2)} Cr</p>
                  </div>
                </div>
                
                <div className="p-4 bg-teal-50 rounded-lg border border-teal-200">
                  <h4 className="font-semibold text-teal-800 mb-3">{compareDistrict}</h4>
                  <div className="space-y-2 text-sm">
                    <p>{t.households}: {(comparisonData.district2.total_households || 0).toLocaleString('en-IN')}</p>
                    <p>{t.personDays}: {((comparisonData.district2.person_days_generated || 0) / 100000).toFixed(1)}L</p>
                    <p>{t.expenditure}: ₹{(comparisonData.district2.total_expenditure || 0).toFixed(2)} Cr</p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Footer Info */}
        <div className="text-center text-sm text-gray-500">
          <p className={language === 'hi' ? 'hindi-text' : ''}>
            {t.lastUpdated}: {new Date(performanceData.last_updated).toLocaleDateString('en-IN')}
          </p>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
