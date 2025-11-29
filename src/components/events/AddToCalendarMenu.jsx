import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel
} from "@/components/ui/dropdown-menu";
import { Calendar, Download, ExternalLink } from "lucide-react";
import { 
  downloadICSFile, 
  getGoogleCalendarLink, 
  getOutlookCalendarLink,
  getOffice365CalendarLink,
  getYahooCalendarLink
} from "./CalendarIntegrationService";

export default function AddToCalendarMenu({ event, language }) {
  const t = (en, ar) => language === "en" ? en : ar;

  const handleDownloadICS = () => {
    downloadICSFile(event, language);
  };

  const handleAddToGoogle = () => {
    const link = getGoogleCalendarLink(event, language);
    window.open(link, '_blank');
  };

  const handleAddToOutlook = () => {
    const link = getOutlookCalendarLink(event, language);
    window.open(link, '_blank');
  };

  const handleAddToOffice365 = () => {
    const link = getOffice365CalendarLink(event, language);
    window.open(link, '_blank');
  };

  const handleAddToYahoo = () => {
    const link = getYahooCalendarLink(event, language);
    window.open(link, '_blank');
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Calendar className="w-4 h-4" />
          {t("Add to Calendar", "أضف للتقويم")}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-xs text-gray-500">
          {t("Choose your calendar", "اختر تقويمك")}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        <DropdownMenuItem onClick={handleAddToGoogle} className="cursor-pointer">
          <ExternalLink className="w-4 h-4 mr-2 text-blue-600" />
          <span>{t("Google Calendar", "تقويم جوجل")}</span>
        </DropdownMenuItem>

        <DropdownMenuItem onClick={handleAddToOutlook} className="cursor-pointer">
          <ExternalLink className="w-4 h-4 mr-2 text-blue-600" />
          <span>{t("Outlook.com", "Outlook.com")}</span>
        </DropdownMenuItem>

        <DropdownMenuItem onClick={handleAddToOffice365} className="cursor-pointer">
          <ExternalLink className="w-4 h-4 mr-2 text-orange-600" />
          <span>{t("Office 365", "Office 365")}</span>
        </DropdownMenuItem>

        <DropdownMenuItem onClick={handleAddToYahoo} className="cursor-pointer">
          <ExternalLink className="w-4 h-4 mr-2 text-purple-600" />
          <span>{t("Yahoo Calendar", "تقويم ياهو")}</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={handleDownloadICS} className="cursor-pointer">
          <Download className="w-4 h-4 mr-2 text-emerald-600" />
          <span>{t("Download .ics File", "تنزيل ملف .ics")}</span>
        </DropdownMenuItem>

        {event.is_recurring && (
          <>
            <DropdownMenuSeparator />
            <div className="px-2 py-1.5">
              <Badge className="bg-purple-100 text-purple-700 text-xs w-full justify-center">
                {t("🔄 Recurring Event", "🔄 فعالية متكررة")}
              </Badge>
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}