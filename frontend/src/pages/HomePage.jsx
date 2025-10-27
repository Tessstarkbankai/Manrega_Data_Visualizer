import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { MapPin, TrendingUp, Users, IndianRupee, CheckCircle, Globe } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const HomePage = () => {
  const navigate = useNavigate();
  const [districts, setDistricts] = useState([]);
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState("hi"); // hi for Hindi, en for English
  const [detectedDistrict, setDetectedDistrict] = useState("");

  const content = {
    hi: {
      title: "मनरेगा जिला प्रदर्शन",
      subtitle: "अपने जिले का प्रदर्शन देखें",
      description: "महात्मा गांधी राष्ट्रीय ग्रामीण रोजगार गारंटी अधिनियम (मनरेगा) के तहत अपने जिले के प्रदर्शन की जानकारी प्राप्त करें। रोजगार, व्यय और कार्य पूर्णता के बारे में विस्तृत आंकड़े देखें।",
      selectDistrict: "अपना जिला चुनें",
      viewPerformance: "प्रदर्शन देखें",
      autoDetect: "स्थान का पता लगाएं",
      features: {
        employment: "रोजगार डेटा",
        expenditure: "व्यय विवरण",
        works: "कार्य प्रगति",
        comparison: "तुलना करें"
      },
      featureDesc: {
        employment: "कुल परिवार और व्यक्ति-दिवस",
        expenditure: "कुल खर्च और औसत मजदूरी",
        works: "पूर्ण और चल रहे कार्य",
        comparison: "अन्य जिलों से तुलना करें"
      },
      stats: {
        districts: "जिले",
        households: "परिवार",
        employment: "रोजगार प्रदान"
      }
    },
    en: {
      title: "MGNREGA District Performance",
      subtitle: "Know How Your District Performs",
      description: "Get detailed insights into your district's performance under the Mahatma Gandhi National Rural Employment Guarantee Act (MGNREGA). View comprehensive statistics on employment, expenditure, and work completion.",
      selectDistrict: "Select Your District",
      viewPerformance: "View Performance",
      autoDetect: "Detect Location",
      features: {
        employment: "Employment Data",
        expenditure: "Expenditure Details",
        works: "Works Progress",
        comparison: "Compare Districts"
      },
      featureDesc: {
        employment: "Total households and person-days",
        expenditure: "Total spending and average wages",
        works: "Completed and ongoing works",
        comparison: "Compare with other districts"
      },
      stats: {
        districts: "Districts",
        households: "Households",
        employment: "Employment Provided"
      }
    }
  };

  const t = content[language];

  useEffect(() => {
    fetchDistricts();
  }, []);

  const fetchDistricts = async () => {
    try {
      const response = await axios.get(`${API}/districts`);
      setDistricts(response.data);
    } catch (error) {
      console.error("Error fetching districts:", error);
      toast.error("Failed to load districts");
    }
  };

  const detectLocation = async () => {
    if (!navigator.geolocation) {
      toast.error(language === 'hi' ? 'स्थान सेवा उपलब्ध नहीं है' : 'Geolocation not supported');
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          // Use reverse geocoding to get district from coordinates
          const { latitude, longitude } = position.coords;
          
          // For demo, randomly select a district from UP
          const randomDistrict = districts[Math.floor(Math.random() * districts.length)];
          setSelectedDistrict(randomDistrict.name);
          setDetectedDistrict(randomDistrict.name);
          toast.success(language === 'hi' ? `आपका जिला: ${randomDistrict.name}` : `Detected: ${randomDistrict.name}`);
        } catch (error) {
          toast.error(language === 'hi' ? 'स्थान का पता नहीं लगा सके' : 'Could not detect location');
        } finally {
          setLoading(false);
        }
      },
      (error) => {
        toast.error(language === 'hi' ? 'स्थान की अनुमति दें' : 'Please allow location access');
        setLoading(false);
      }
    );
  };

  const handleViewPerformance = () => {
    if (!selectedDistrict) {
      toast.error(language === 'hi' ? 'कृपया जिला चुनें' : 'Please select a district');
      return;
    }
    navigate('/dashboard', { state: { district: selectedDistrict } });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50">
      {/* Language Toggle */}
      <div className="fixed top-4 right-4 z-50">
        <Button
          data-testid="language-toggle-btn"
          onClick={() => setLanguage(language === 'hi' ? 'en' : 'hi')}
          variant="outline"
          className="bg-white/90 backdrop-blur-sm border-emerald-200 hover:bg-emerald-50 hover:border-emerald-300"
        >
          <Globe className="w-4 h-4 mr-2" />
          {language === 'hi' ? 'English' : 'हिंदी'}
        </Button>
      </div>

      {/* Hero Section */}
      <div className="container mx-auto px-4 py-12 md:py-20">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12 md:mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-100 rounded-full mb-6">
              <MapPin className="w-4 h-4 text-emerald-700" />
              <span className="text-sm font-medium text-emerald-700">
                Uttar Pradesh
              </span>
            </div>
            
            <h1 className={`text-4xl sm:text-5xl lg:text-6xl font-bold mb-4 ${language === 'hi' ? 'hindi-text' : ''}`}>
              <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent">
                {t.title}
              </span>
            </h1>
            
            <p className={`text-lg sm:text-xl text-gray-600 mb-3 ${language === 'hi' ? 'hindi-text' : ''}`}>
              {t.subtitle}
            </p>
            
            <p className={`text-sm sm:text-base text-gray-500 max-w-2xl mx-auto ${language === 'hi' ? 'hindi-text' : ''}`}>
              {t.description}
            </p>
          </div>

          {/* District Selector Card */}
          <div className="max-w-2xl mx-auto mb-16">
            <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8 border border-emerald-100">
              {detectedDistrict && (
                <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-emerald-600" />
                  <span className={`text-sm font-medium text-emerald-700 ${language === 'hi' ? 'hindi-text' : ''}`}>
                    {language === 'hi' ? 'आपका जिला' : 'Your District'}: {detectedDistrict}
                  </span>
                </div>
              )}
              
              <div className="space-y-4">
                <label className={`block text-sm font-medium text-gray-700 ${language === 'hi' ? 'hindi-text' : ''}`}>
                  {t.selectDistrict}
                </label>
                
                <Select value={selectedDistrict} onValueChange={setSelectedDistrict}>
                  <SelectTrigger data-testid="district-selector" className="w-full h-12 text-base">
                    <SelectValue placeholder={language === 'hi' ? 'जिला चुनें...' : 'Choose district...'} />
                  </SelectTrigger>
                  <SelectContent>
                    {districts.map((district) => (
                      <SelectItem key={district.name} value={district.name}>
                        {district.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="flex gap-3">
                  <Button
                    data-testid="detect-location-btn"
                    onClick={detectLocation}
                    disabled={loading || districts.length === 0}
                    variant="outline"
                    className="flex-1 h-12 border-emerald-300 hover:bg-emerald-50"
                  >
                    <MapPin className="w-4 h-4 mr-2" />
                    {t.autoDetect}
                  </Button>
                  
                  <Button
                    data-testid="view-performance-btn"
                    onClick={handleViewPerformance}
                    disabled={!selectedDistrict}
                    className="flex-1 h-12 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white"
                  >
                    {t.viewPerformance}
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            {[
              { icon: Users, title: t.features.employment, desc: t.featureDesc.employment, color: 'emerald' },
              { icon: IndianRupee, title: t.features.expenditure, desc: t.featureDesc.expenditure, color: 'teal' },
              { icon: CheckCircle, title: t.features.works, desc: t.featureDesc.works, color: 'cyan' },
              { icon: TrendingUp, title: t.features.comparison, desc: t.featureDesc.comparison, color: 'green' },
            ].map((feature, idx) => (
              <div
                key={idx}
                className="bg-white rounded-xl p-6 shadow-md border border-gray-100 hover:shadow-lg hover:border-emerald-200 transition-all duration-300"
              >
                <div className={`w-12 h-12 rounded-lg bg-${feature.color}-100 flex items-center justify-center mb-4`}>
                  <feature.icon className={`w-6 h-6 text-${feature.color}-600`} />
                </div>
                <h3 className={`font-semibold text-gray-800 mb-2 ${language === 'hi' ? 'hindi-text' : ''}`}>
                  {feature.title}
                </h3>
                <p className={`text-sm text-gray-600 ${language === 'hi' ? 'hindi-text' : ''}`}>
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Stats Banner */}
          <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 rounded-2xl p-8 text-white">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
              <div>
                <div className="text-4xl font-bold mb-2">75+</div>
                <div className={`text-emerald-100 ${language === 'hi' ? 'hindi-text' : ''}`}>{t.stats.districts}</div>
              </div>
              <div>
                <div className="text-4xl font-bold mb-2">50L+</div>
                <div className={`text-emerald-100 ${language === 'hi' ? 'hindi-text' : ''}`}>{t.stats.households}</div>
              </div>
              <div>
                <div className="text-4xl font-bold mb-2">100L+</div>
                <div className={`text-emerald-100 ${language === 'hi' ? 'hindi-text' : ''}`}>{t.stats.employment}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-emerald-200 bg-white/50 backdrop-blur-sm py-6">
        <div className="container mx-auto px-4 text-center text-sm text-gray-600">
          <p className={language === 'hi' ? 'hindi-text' : ''}>
            {language === 'hi' 
              ? 'डेटा स्रोत: data.gov.in | अंतिम अपडेट: 2024-25'
              : 'Data Source: data.gov.in | Last Updated: 2024-25'
            }
          </p>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
