import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { MapPin, Navigation, Clock, Phone, Globe, Search, Loader } from "lucide-react";

export default function NearbyMosquesFinder({ language = "en" }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [location, setLocation] = useState(null);
  const [mosques, setMosques] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  const t = (en, ar) => language === "en" ? en : ar;

  const findNearbyMosques = () => {
    setLoading(true);
    setError(null);

    if (!navigator.geolocation) {
      setError(t("Geolocation is not supported", "الموقع الجغرافي غير مدعوم"));
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setLocation({ lat: latitude, lng: longitude });

        // In a real implementation, you would call an API like Google Places
        // For now, we'll show some example mosques in the Rockford area
        const exampleMosques = [
          {
            id: "1",
            name: "Muslim Association of Greater Rockford (MAGR)",
            address: "Rockford, IL",
            distance: "0.5 mi",
            phone: "Visit magr.org",
            website: "https://magr.org",
            services: ["5 Daily Prayers", "Jummah", "Quran Classes", "Youth Programs"],
            prayerTimes: {
              fajr: "6:00 AM",
              dhuhr: "12:30 PM",
              asr: "3:45 PM",
              maghrib: "5:30 PM",
              isha: "7:00 PM"
            }
          },
          {
            id: "2",
            name: "Islamic Center of Rockford",
            address: "Rockford, IL",
            distance: "2.3 mi",
            services: ["5 Daily Prayers", "Jummah", "Community Events"],
            prayerTimes: {
              fajr: "6:00 AM",
              dhuhr: "12:30 PM",
              asr: "3:45 PM",
              maghrib: "5:30 PM",
              isha: "7:00 PM"
            }
          }
        ];

        setMosques(exampleMosques);
        setLoading(false);
      },
      (err) => {
        setError(t("Unable to get your location", "تعذر الحصول على موقعك"));
        setLoading(false);
      }
    );
  };

  const searchByCity = async () => {
    if (!searchQuery.trim()) return;

    setLoading(true);
    setError(null);

    // Simulate search - in real implementation, use geocoding + places API
    setTimeout(() => {
      const exampleResults = [
        {
          id: "3",
          name: `Mosque in ${searchQuery}`,
          address: searchQuery,
          distance: "N/A",
          services: ["5 Daily Prayers", "Jummah"],
          prayerTimes: {
            fajr: "Check with mosque",
            dhuhr: "Check with mosque",
            asr: "Check with mosque",
            maghrib: "Check with mosque",
            isha: "Check with mosque"
          }
        }
      ];
      
      setMosques(exampleResults);
      setLoading(false);
    }, 1000);
  };

  const openDirections = (mosque) => {
    const query = encodeURIComponent(mosque.name + " " + mosque.address);
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
  };

  return (
    <div className="space-y-4">
      {/* Search Options */}
      <div className="space-y-3">
        <Button
          onClick={findNearbyMosques}
          disabled={loading}
          className="w-full bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600"
        >
          {loading ? (
            <>
              <Loader className="w-4 h-4 mr-2 animate-spin" />
              {t("Finding...", "جاري البحث...")}
            </>
          ) : (
            <>
              <MapPin className="w-4 h-4 mr-2" />
              {t("Find Mosques Near Me", "ابحث عن المساجد القريبة")}
            </>
          )}
        </Button>

        <div className="flex gap-2">
          <Input
            placeholder={t("Search by city or zip code", "البحث بالمدينة أو الرمز البريدي")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && searchByCity()}
            className="dark:bg-gray-700 dark:text-white"
          />
          <Button
            variant="outline"
            onClick={searchByCity}
            disabled={loading || !searchQuery.trim()}
            className="dark:border-gray-600 dark:text-gray-200"
          >
            <Search className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-red-700 dark:text-red-400 text-sm">{error}</p>
        </div>
      )}

      {/* Results */}
      {mosques.length > 0 && (
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {mosques.map((mosque) => (
            <Card key={mosque.id} className="hover:shadow-md transition-shadow dark:bg-gray-700">
              <CardContent className="p-4">
                <div className="space-y-3">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white mb-1">
                        {mosque.name}
                      </h3>
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                        <MapPin className="w-3 h-3" />
                        {mosque.address}
                      </div>
                    </div>
                    {mosque.distance && (
                      <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                        {mosque.distance}
                      </Badge>
                    )}
                  </div>

                  {/* Services */}
                  {mosque.services && (
                    <div className="flex flex-wrap gap-1">
                      {mosque.services.map((service, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs dark:border-gray-600 dark:text-gray-300">
                          {service}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Prayer Times */}
                  {mosque.prayerTimes && (
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                      <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {t("Prayer Times", "أوقات الصلاة")}
                      </p>
                      <div className="grid grid-cols-5 gap-2 text-xs">
                        {Object.entries(mosque.prayerTimes).map(([prayer, time]) => (
                          <div key={prayer} className="text-center">
                            <p className="text-gray-600 dark:text-gray-400 capitalize">{prayer}</p>
                            <p className="font-medium text-gray-900 dark:text-white">{time}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openDirections(mosque)}
                      className="flex-1 dark:border-gray-600 dark:text-gray-200"
                    >
                      <Navigation className="w-3 h-3 mr-1" />
                      {t("Directions", "اتجاهات")}
                    </Button>
                    {mosque.phone && (
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        className="flex-1 dark:border-gray-600 dark:text-gray-200"
                      >
                        <a href={mosque.phone.startsWith('http') ? mosque.phone : `tel:${mosque.phone}`}>
                          <Phone className="w-3 h-3 mr-1" />
                          {t("Contact", "اتصال")}
                        </a>
                      </Button>
                    )}
                    {mosque.website && (
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        className="flex-1 dark:border-gray-600 dark:text-gray-200"
                      >
                        <a href={mosque.website} target="_blank" rel="noopener noreferrer">
                          <Globe className="w-3 h-3 mr-1" />
                          {t("Website", "موقع")}
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {mosques.length === 0 && !loading && !error && (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <MapPin className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>{t("Search for mosques near you", "ابحث عن المساجد القريبة منك")}</p>
        </div>
      )}
    </div>
  );
}