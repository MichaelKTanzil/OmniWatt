import React from 'react';
import { 
  Snowflake, Tv, Laptop, Monitor, WashingMachine, ChefHat, Fan, Wind, Gamepad2, Volume2, HelpCircle
} from 'lucide-react';
import { deviceTypesDB } from './devicesData';

export interface Device {
  id: string;
  name: string;
  brand?: string;
  type?: string;
  wattage: number;
  count: number;
  dailyUsageHours: number;
}

export interface DeviceTemplate {
  name: string;
  category: string;
  wattage: number;
  dailyUsageHours: number;
  iconName: string;
  brand?: string;
  type?: string;
}

export const templates: DeviceTemplate[] = [
  { name: 'Smart TV', category: 'TV', wattage: 100, dailyUsageHours: 5, iconName: 'Tv' },
  { name: 'Air Conditioner', category: 'AC', wattage: 800, dailyUsageHours: 8, iconName: 'Snowflake' },
  { name: 'Laptop', category: 'Laptop', wattage: 65, dailyUsageHours: 6, iconName: 'Laptop' },
  { name: 'Desktop PC', category: 'PC', wattage: 350, dailyUsageHours: 4, iconName: 'Monitor' },
  { name: 'Refrigerator', category: 'Kulkas', wattage: 120, dailyUsageHours: 24, iconName: 'Snowflake' },
  { name: 'Washing Machine', category: 'Mesin Cuci', wattage: 400, dailyUsageHours: 1, iconName: 'WashingMachine' },
  { name: 'Microwave Oven', category: 'Dapur', wattage: 1000, dailyUsageHours: 0.5, iconName: 'ChefHat' },
  { name: 'Rice Cooker', category: 'Dapur', wattage: 400, dailyUsageHours: 2, iconName: 'ChefHat' },
  { name: 'Stand Fan', category: 'Rumah Tangga', wattage: 50, dailyUsageHours: 12, iconName: 'Fan' },
  { name: 'Vacuum Cleaner', category: 'Rumah Tangga', wattage: 600, dailyUsageHours: 0.5, iconName: 'Wind' },
  { name: 'Game Console', category: 'Gaming', wattage: 150, dailyUsageHours: 3, iconName: 'Gamepad2' },
  { name: 'Sound System', category: 'Audio', wattage: 80, dailyUsageHours: 2, iconName: 'Volume2' },
];

export const iconMap: Record<string, React.ComponentType<any>> = {
  Tv: Tv,
  Laptop: Laptop,
  Monitor: Monitor,
  Snowflake: Snowflake,
  WashingMachine: WashingMachine,
  ChefHat: ChefHat,
  Fan: Fan,
  Wind: Wind,
  Gamepad2: Gamepad2,
  Volume2: Volume2,
  HelpCircle: HelpCircle,
};

export function getDeviceIcon(iconName: string) {
  const IconComponent = iconMap[iconName];
  return IconComponent ? <IconComponent className="w-4 h-4" /> : <HelpCircle className="w-4 h-4" />;
}

export const getIconNameForCategory = (category: string): string => {
  const cat = category.toLowerCase();
  if (cat.includes('tv')) return 'Tv';
  if (cat.includes('ac') || cat.includes('conditioner')) return 'Snowflake';
  if (cat.includes('laptop')) return 'Laptop';
  if (cat.includes('pc') || cat.includes('computer')) return 'Monitor';
  if (cat.includes('kulkas') || cat.includes('refrigerator')) return 'Snowflake';
  if (cat.includes('mesin cuci') || cat.includes('wash')) return 'WashingMachine';
  if (cat.includes('dapur') || cat.includes('kitchen') || cat.includes('microwave') || cat.includes('oven')) return 'ChefHat';
  if (cat.includes('rumah tangga')) {
    if (cat.includes('vacuum') || cat.includes('cleaner')) return 'Wind';
    return 'Fan';
  }
  if (cat.includes('gaming')) return 'Gamepad2';
  if (cat.includes('monitor')) return 'Monitor';
  if (cat.includes('audio') || cat.includes('speaker')) return 'Volume2';
  return 'HelpCircle';
};

export function getIconForDevice(deviceName: string, deviceType?: string) {
  const devNameLower = deviceName.toLowerCase().trim();
  const devTypeLower = (deviceType || '').toLowerCase().trim();

  // 1. Try to find matched category in the deviceTypesDB database
  for (const category of Object.keys(deviceTypesDB)) {
    for (const brand of Object.keys(deviceTypesDB[category])) {
      const found = deviceTypesDB[category][brand].some(m => {
        const mNameLower = m.name.toLowerCase().trim();
        return mNameLower === devNameLower || mNameLower === devTypeLower || devNameLower.includes(mNameLower) || devTypeLower.includes(mNameLower);
      });
      if (found) {
        const iconName = getIconNameForCategory(category);
        const IconComponent = iconMap[iconName];
        if (IconComponent) {
          return <IconComponent className="w-4 h-4 text-slate-500 dark:text-slate-400" />;
        }
      }
    }
  }

  // 2. Fallback to keyword matching
  const name = (deviceName + ' ' + (deviceType || '')).toLowerCase();
  if (name.includes('tv') || name.includes('television')) return <Tv className="w-4 h-4 text-slate-500 dark:text-slate-400" />;
  if (name.includes('ac') || name.includes('conditioner') || name.includes('kulkas') || name.includes('refrigerator') || name.includes('chiller') || name.includes('cooler')) return <Snowflake className="w-4 h-4 text-slate-500 dark:text-slate-400" />;
  if (name.includes('laptop') || name.includes('macbook') || name.includes('notebook')) return <Laptop className="w-4 h-4 text-slate-500 dark:text-slate-400" />;
  if (name.includes('pc') || name.includes('computer') || name.includes('desktop') || name.includes('monitor') || name.includes('screen')) return <Monitor className="w-4 h-4 text-slate-500 dark:text-slate-400" />;
  if (name.includes('washing') || name.includes('cuci') || name.includes('dryer') || name.includes('wash')) return <WashingMachine className="w-4 h-4 text-slate-500 dark:text-slate-400" />;
  if (name.includes('rice') || name.includes('cooker') || name.includes('microwave') || name.includes('oven') || name.includes('blender') || name.includes('mixer') || name.includes('dapur') || name.includes('magic')) return <ChefHat className="w-4 h-4 text-slate-500 dark:text-slate-400" />;
  if (name.includes('fan') || name.includes('kipas') || name.includes('exhaust') || name.includes('ventilator')) return <Fan className="w-4 h-4 text-slate-500 dark:text-slate-400" />;
  if (name.includes('vacuum') || name.includes('cleaner') || name.includes('sapu') || name.includes('blower')) return <Wind className="w-4 h-4 text-slate-500 dark:text-slate-400" />;
  if (name.includes('playstation') || name.includes('xbox') || name.includes('switch') || name.includes('gaming') || name.includes('game') || name.includes('console')) return <Gamepad2 className="w-4 h-4 text-slate-500 dark:text-slate-400" />;
  if (name.includes('speaker') || name.includes('audio') || name.includes('sound') || name.includes('music') || name.includes('home theater')) return <Volume2 className="w-4 h-4 text-slate-500 dark:text-slate-400" />;
  return <HelpCircle className="w-4 h-4 text-slate-500 dark:text-slate-400" />;
}

export const getDefaultUsageHours = (category: string): number => {
  const cat = category.toLowerCase();
  if (cat.includes('tv')) return 5;
  if (cat.includes('ac') || cat.includes('conditioner')) return 8;
  if (cat.includes('laptop')) return 6;
  if (cat.includes('pc') || cat.includes('computer')) return 4;
  if (cat.includes('kulkas') || cat.includes('refrigerator')) return 24;
  if (cat.includes('mesin cuci') || cat.includes('wash')) return 1;
  if (cat.includes('dapur') || cat.includes('kitchen') || cat.includes('oven') || cat.includes('microwave')) return 1;
  if (cat.includes('rumah tangga') || cat.includes('fan') || cat.includes('kipas')) return 6;
  if (cat.includes('gaming')) return 3;
  if (cat.includes('monitor')) return 6;
  if (cat.includes('audio') || cat.includes('speaker')) return 2;
  return 4;
};

export const compressImage = (
  file: File,
  maxSize = 768,
  quality = 0.7,
): Promise<{ base64: string; mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxSize || height > maxSize) {
        if (width > height) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Canvas not supported"));
      ctx.drawImage(img, 0, 0, width, height);

      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      resolve({ base64: dataUrl, mimeType: "image/jpeg" });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load image"));
    };
    img.src = url;
  });
};
