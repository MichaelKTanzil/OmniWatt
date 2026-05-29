import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Plus, Trash2, Edit2, List, Home as HomeIcon, LayoutGrid, Info, 
  ChevronUp, ChevronDown, Check, X, Snowflake, Tv, Laptop, 
  Monitor, WashingMachine, ChefHat, Fan, Wind, Gamepad2, Volume2, 
  HelpCircle, ArrowRight, Settings, Trash, Camera
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../lib/firebase';
import { collection, query, onSnapshot, deleteDoc, doc, where, addDoc, updateDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/errors';
import { deviceTypesDB } from '../lib/devicesData';

export interface Device {
  id: string;
  name: string;
  brand?: string;
  type?: string;
  wattage: number;
  count: number;
  dailyUsageHours: number;
}

interface RoomLayout {
  id: string;
  name: string;
}

interface FloorLayout {
  id: string;
  name: string;
  rooms: RoomLayout[];
}

interface HouseStructure {
  name?: string;
  floors: FloorLayout[];
  deviceToRoomMap: Record<string, string>; // deviceId -> roomId
}

interface DeviceTemplate {
  name: string;
  category: string;
  wattage: number;
  dailyUsageHours: number;
  iconName: string;
  brand?: string;
  type?: string;
}

const templates: DeviceTemplate[] = [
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

const iconMap: Record<string, React.ComponentType<any>> = {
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
          return <IconComponent className="w-4 h-4 text-slate-500 dark:text-slate-405" />;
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

export default function DevicesList() {
  const { user, userData } = useAuth();
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [removeMode, setRemoveMode] = useState(false);

  // New states for House Layout view
  const [viewMode, setViewMode] = useState<'list' | 'house'>('list');
  const [houseStructure, setHouseStructure] = useState<HouseStructure>({ name: 'House Model', floors: [], deviceToRoomMap: {} });
  
  // Building Name editing state
  const [editingBuildingName, setEditingBuildingName] = useState(false);
  const [tempBuildingName, setTempBuildingName] = useState('');
  
  // Customization state
  const [editingFloorId, setEditingFloorId] = useState<string | null>(null);
  const [editingFloorName, setEditingFloorName] = useState('');
  const [isAddingFloor, setIsAddingFloor] = useState(false);
  const [newFloorName, setNewFloorName] = useState('');

  const [addingRoomToFloorId, setAddingRoomToFloorId] = useState<string | null>(null);
  const [newRoomName, setNewRoomName] = useState('');
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [editingRoomName, setEditingRoomName] = useState('');

  // Catalog step states
  const [catalogStep, setCatalogStep] = useState<'categories' | 'brands' | 'models'>('categories');
  const [catalogCategory, setCatalogCategory] = useState('');
  const [catalogBrand, setCatalogBrand] = useState('');

  // Scanning state
  const [scanningState, setScanningState] = useState({ loading: false, status: '' });

  // Drag and Drop & click placement states
  const [draggedItem, setDraggedItem] = useState<{ type: 'template' | 'device' | 'move' | 'dbModel' | 'custom'; templateIndex?: number; deviceId?: string; sourceRoomId?: string } | null>(null);
  const [dragOverRoomId, setDragOverRoomId] = useState<string | null>(null);
  const [activeSelection, setActiveSelection] = useState<{ type: 'template'; template: DeviceTemplate } | { type: 'device'; deviceId: string } | null>(null);

  // Quick Add State
  const [quickAdd, setQuickAdd] = useState<{ isOpen: boolean; roomId: string; roomName: string; template: DeviceTemplate } | null>(null);
  const [quickAddName, setQuickAddName] = useState('');
  const [quickAddBrand, setQuickAddBrand] = useState('');
  const [quickAddType, setQuickAddType] = useState('');
  const [quickAddWattage, setQuickAddWattage] = useState('');
  const [quickAddCount, setQuickAddCount] = useState('1');
  const [quickAddUsage, setQuickAddUsage] = useState('');
  const [savingQuickAdd, setSavingQuickAdd] = useState(false);

  // Room Quick Add Selector (Mobile Fallback)
  const [roomForQuickAddSelector, setRoomForQuickAddSelector] = useState<{ id: string; name: string } | null>(null);

  // Details Edit States
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBrand, setEditBrand] = useState('');
  const [editType, setEditType] = useState('');
  const [editWattage, setEditWattage] = useState('');
  const [editCount, setEditCount] = useState('');
  const [editDailyHours, setEditDailyHours] = useState('');

  // Fetch Firestore Devices
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'users', user.uid, 'devices'),
      where('userId', '==', user.uid)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const devs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Device));
      setDevices(devs);
      setLoading(false);
    }, (error) => {
      console.error(error);
      setLoading(false);
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/devices`);
    });
    
    return () => unsubscribe();
  }, [user]);

  // Load House Structure on Mount or user change
  useEffect(() => {
    if (!user) return;
    const saved = localStorage.getItem(`omniwatt_house_structure_${user.uid}`);
    if (saved) {
      try {
        setHouseStructure(JSON.parse(saved));
      } catch (e) {
        console.error("Error parsing house structure, loading default", e);
        initializeDefaultStructure();
      }
    } else {
      initializeDefaultStructure();
    }
  }, [user]);

  // Prefill Edit states in details modal
  useEffect(() => {
    if (selectedDevice) {
      setEditName(selectedDevice.name || '');
      setEditBrand(selectedDevice.brand || '');
      setEditType(selectedDevice.type || '');
      setEditWattage(String(selectedDevice.wattage || ''));
      setEditCount(String(selectedDevice.count || '1'));
      setEditDailyHours(String(selectedDevice.dailyUsageHours || ''));
      setIsEditing(false);
    }
  }, [selectedDevice]);

  const initializeDefaultStructure = () => {
    const defaultStructure: HouseStructure = {
      name: 'House Model',
      floors: [
        {
          id: 'floor-2',
          name: '2nd Floor',
          rooms: [
            { id: 'room-bedroom-1', name: 'Bedroom' },
            { id: 'room-office-1', name: 'Office' }
          ]
        },
        {
          id: 'floor-1',
          name: '1st Floor',
          rooms: [
            { id: 'room-living-1', name: 'Living Room' },
            { id: 'room-kitchen-1', name: 'Kitchen' }
          ]
        }
      ],
      deviceToRoomMap: {}
    };
    setHouseStructure(defaultStructure);
    if (user) {
      localStorage.setItem(`omniwatt_house_structure_${user.uid}`, JSON.stringify(defaultStructure));
    }
  };

  const saveHouseStructure = (newStructure: HouseStructure) => {
    setHouseStructure(newStructure);
    if (user) {
      localStorage.setItem(`omniwatt_house_structure_${user.uid}`, JSON.stringify(newStructure));
    }
  };

  const handleSaveBuildingName = () => {
    if (!tempBuildingName.trim()) return;
    saveHouseStructure({
      ...houseStructure,
      name: tempBuildingName.trim()
    });
    setEditingBuildingName(false);
  };

  const removeDevices = async (ids: string[]) => {
    if (!user || ids.length === 0) return;
    try {
      await Promise.all(ids.map((id) => deleteDoc(doc(db, 'users', user.uid, 'devices', id))));
      setSelectedIds([]);
      if (selectedDevice && ids.includes(selectedDevice.id)) setSelectedDevice(null);

      // Clean up layout mappings
      const updatedMap = { ...houseStructure.deviceToRoomMap };
      let mapChanged = false;
      ids.forEach(id => {
        if (updatedMap[id]) {
          delete updatedMap[id];
          mapChanged = true;
        }
      });
      if (mapChanged) {
        saveHouseStructure({
          ...houseStructure,
          deviceToRoomMap: updatedMap
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/devices`);
    }
  };

  // House Customization Handlers
  const handleAddFloor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFloorName.trim()) return;
    const newFloor = {
      id: `floor-${Date.now()}`,
      name: newFloorName.trim(),
      rooms: []
    };
    // Highest floor sits on top (index 0)
    const updatedFloors = [newFloor, ...houseStructure.floors];
    saveHouseStructure({
      ...houseStructure,
      floors: updatedFloors
    });
    setNewFloorName('');
    setIsAddingFloor(false);
  };

  const handleRenameFloor = (floorId: string) => {
    if (!editingFloorName.trim()) return;
    const updatedFloors = houseStructure.floors.map(f => f.id === floorId ? { ...f, name: editingFloorName.trim() } : f);
    saveHouseStructure({
      ...houseStructure,
      floors: updatedFloors
    });
    setEditingFloorId(null);
  };

  const handleDeleteFloor = (floorId: string) => {
    const floorToDelete = houseStructure.floors.find(f => f.id === floorId);
    if (!floorToDelete) return;
    
    const roomIds = floorToDelete.rooms.map(r => r.id);
    const updatedMap = { ...houseStructure.deviceToRoomMap };
    Object.keys(updatedMap).forEach(devId => {
      if (roomIds.includes(updatedMap[devId])) {
        delete updatedMap[devId];
      }
    });

    const updatedFloors = houseStructure.floors.filter(f => f.id !== floorId);
    saveHouseStructure({
      ...houseStructure,
      floors: updatedFloors,
      deviceToRoomMap: updatedMap
    });
  };

  const moveFloor = (index: number, direction: 'up' | 'down') => {
    const newFloors = [...houseStructure.floors];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newFloors.length) return;
    
    const temp = newFloors[index];
    newFloors[index] = newFloors[targetIndex];
    newFloors[targetIndex] = temp;
    
    saveHouseStructure({
      ...houseStructure,
      floors: newFloors
    });
  };

  const handleAddRoom = (floorId: string) => {
    if (!newRoomName.trim()) return;
    const newRoom = {
      id: `room-${Date.now()}`,
      name: newRoomName.trim()
    };
    const updatedFloors = houseStructure.floors.map(f => f.id === floorId ? { ...f, rooms: [...f.rooms, newRoom] } : f);
    saveHouseStructure({
      ...houseStructure,
      floors: updatedFloors
    });
    setNewRoomName('');
    setAddingRoomToFloorId(null);
  };

  const handleRenameRoom = (roomId: string) => {
    if (!editingRoomName.trim()) return;
    const updatedFloors = houseStructure.floors.map(f => ({
      ...f,
      rooms: f.rooms.map(r => r.id === roomId ? { ...r, name: editingRoomName.trim() } : r)
    }));
    saveHouseStructure({
      ...houseStructure,
      floors: updatedFloors
    });
    setEditingRoomId(null);
  };

  const handleDeleteRoom = (roomId: string) => {
    const updatedMap = { ...houseStructure.deviceToRoomMap };
    Object.keys(updatedMap).forEach(devId => {
      if (updatedMap[devId] === roomId) {
        delete updatedMap[devId];
      }
    });

    const updatedFloors = houseStructure.floors.map(f => ({
      ...f,
      rooms: f.rooms.filter(r => r.id !== roomId)
    }));
    saveHouseStructure({
      ...houseStructure,
      floors: updatedFloors,
      deviceToRoomMap: updatedMap
    });
  };

  // Drag and drop assignment logic
  const handleAssignDeviceToRoom = (deviceId: string, roomId: string) => {
    const updatedMap = { ...houseStructure.deviceToRoomMap, [deviceId]: roomId };
    saveHouseStructure({
      ...houseStructure,
      deviceToRoomMap: updatedMap
    });
  };

  const handleUnassignDevice = (deviceId: string) => {
    const updatedMap = { ...houseStructure.deviceToRoomMap };
    delete updatedMap[deviceId];
    saveHouseStructure({
      ...houseStructure,
      deviceToRoomMap: updatedMap
    });
  };

  const openQuickAdd = (template: DeviceTemplate, roomId: string, roomName: string) => {
    setQuickAdd({
      isOpen: true,
      roomId,
      roomName,
      template
    });
    if (template.category && template.category !== 'Custom') {
      setQuickAddName(template.category);
      setQuickAddBrand(template.brand || '');
      setQuickAddType(template.name);
    } else {
      setQuickAddName(template.name);
      setQuickAddBrand(template.brand || '');
      setQuickAddType(template.type || '');
    }
    setQuickAddWattage(String(template.wattage));
    setQuickAddCount('1');
    setQuickAddUsage(String(template.dailyUsageHours));
  };

  const handleSaveQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickAdd || !user) return;
    setSavingQuickAdd(true);
    try {
      const payload = {
        name: quickAddName.trim(),
        brand: quickAddBrand.trim() || '',
        type: quickAddType.trim() || '',
        wattage: Number(quickAddWattage),
        count: Number(quickAddCount),
        dailyUsageHours: Number(quickAddUsage),
        createdAt: Date.now(),
        userId: user.uid,
      };

      const docRef = await addDoc(collection(db, "users", user.uid, "devices"), payload);
      handleAssignDeviceToRoom(docRef.id, quickAdd.roomId);
      setQuickAdd(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/devices`);
    } finally {
      setSavingQuickAdd(false);
    }
  };

  // Handle drops on rooms
  const handleDropOnRoom = (e: React.DragEvent, roomId: string, roomName: string) => {
    e.preventDefault();
    setDragOverRoomId(null);
    try {
      const dataStr = e.dataTransfer.getData('text/plain');
      if (!dataStr) return;
      const data = JSON.parse(dataStr);
      
      if (data.type === 'template') {
        const template = templates[data.templateIndex];
        openQuickAdd(template, roomId, roomName);
      } else if (data.type === 'dbModel') {
        const template: DeviceTemplate = {
          name: data.modelName,
          category: data.category,
          wattage: data.wattage,
          dailyUsageHours: getDefaultUsageHours(data.category),
          iconName: getIconNameForCategory(data.category),
          brand: data.brand
        };
        openQuickAdd(template, roomId, roomName);
      } else if (data.type === 'custom') {
        const template: DeviceTemplate = {
          name: '',
          category: 'Custom',
          wattage: 100,
          dailyUsageHours: 4,
          iconName: 'HelpCircle'
        };
        openQuickAdd(template, roomId, roomName);
      } else if (data.type === 'device') {
        handleAssignDeviceToRoom(data.deviceId, roomId);
      } else if (data.type === 'move') {
        handleAssignDeviceToRoom(data.deviceId, roomId);
      }
    } catch (err) {
      console.error("Drop error", err);
    }
  };

  // Place selected fallback item on click
  const handleRoomClickToPlace = (roomId: string, roomName: string) => {
    if (!activeSelection) return;
    
    if (activeSelection.type === 'template') {
      openQuickAdd(activeSelection.template, roomId, roomName);
    } else if (activeSelection.type === 'device') {
      handleAssignDeviceToRoom(activeSelection.deviceId, roomId);
    }
    
    setActiveSelection(null);
  };

  const handleSidebarScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];

    setScanningState({ loading: true, status: 'Compressing image...' });
    try {
      const { base64 } = await compressImage(file);
      setScanningState({ loading: true, status: 'Analyzing with Vision AI...' });

      const apiKey = import.meta.env.VITE_GROQ_API_KEY;
      if (!apiKey) {
        throw new Error("Groq API Key tidak ditemukan. Cek .env lu.");
      }

      const prompt = `Identify this electronic device. Reply with a JSON object strictly containing: 
      {
        "name": "Short general name (e.g. TV, Laptop)", 
        "brand": "Brand if visible, else empty", 
        "type": "Model/Type if visible, else empty", 
        "category": "Pick one matching categories (TV, Laptop, PC, AC, Kulkas, Mesin Cuci, Dapur, Rumah Tangga, Gaming, Monitor, Audio)",
        "wattage": estimated wattage in numbers
      }. Do not wrap the JSON in markdown blocks like \`\`\`json. Return raw JSON only.`;

      const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: "meta-llama/llama-4-scout-17b-16e-instruct",
            response_format: { type: "json_object" },
            messages: [
              {
                role: "user",
                content: [
                  { type: "text", text: prompt },
                  {
                    type: "image_url",
                    image_url: {
                      url: base64,
                    },
                  },
                ],
              },
            ],
            max_tokens: 1024,
            temperature: 1,
          }),
        },
      );

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const data = await response.json();
      const text = data.choices?.[0]?.message?.content;
      let result = {};
      if (text) {
        try {
          const cleanedText = text.replace(/^```json\s*/i, "").replace(/^```\s*/, "").replace(/\s*```$/, "").trim();
          result = JSON.parse(cleanedText);
        } catch (parseErr) {
          console.error("JSON parsing error:", parseErr, "Raw text:", text);
          result = JSON.parse(text);
        }
      }

      const detectedCategory = result.category || 'Custom';
      const detectedName = result.name || 'Scanned Device';
      
      const scannedTemplate: DeviceTemplate = {
        name: detectedName,
        category: detectedCategory,
        wattage: Number(result.wattage) || 100,
        dailyUsageHours: getDefaultUsageHours(detectedCategory),
        iconName: getIconNameForCategory(detectedCategory)
      };

      setActiveSelection({
        type: 'template',
        template: scannedTemplate
      });

      setScanningState({ loading: false, status: '' });
      alert(`Scanned: ${scannedTemplate.name} (${scannedTemplate.wattage}W). Click a room in the house to place it!`);
    } catch (error) {
      console.error("Error scanning device:", error);
      alert("Failed to scan device. Please add manually.");
      setScanningState({ loading: false, status: '' });
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === devices.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(devices.map((device) => device.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const toggleRemoveMode = () => {
    setRemoveMode((prev) => {
      if (prev) setSelectedIds([]);
      return !prev;
    });
  };

  const rate = userData?.dailyRate || 1444.7;
  const unassignedDevices = devices.filter(d => !houseStructure.deviceToRoomMap[d.id]);

  if (loading) return <div className="animate-pulse py-10 text-center text-slate-500 dark:text-slate-400">Loading Devices...</div>;

  return (
    <div className="space-y-6 max-w-[1024px] mx-auto w-full">
      <div className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-[2.5rem] p-4 sm:p-8 -mt-2">
        
        {/* Header and Toggle Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Active Devices</h2>
            
            {/* View Mode Toggle */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${viewMode === 'list' ? 'bg-white dark:bg-slate-700 text-indigo-650 dark:text-white shadow-xs' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
              <button
                onClick={() => setViewMode('house')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${viewMode === 'house' ? 'bg-white dark:bg-slate-700 text-indigo-650 dark:text-white shadow-xs' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}
              >
                <HomeIcon className="h-3.5 w-3.5" />
                {houseStructure.name || 'House Model'}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {viewMode === 'list' && (
              <button
                onClick={toggleRemoveMode}
                className={`font-semibold text-xs sm:text-sm py-2 sm:py-2.5 px-3 sm:px-5 rounded-2xl flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer ${removeMode ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-red-50 dark:bg-red-500/10 text-red-600 hover:text-red-700'}`}
              >
                <Trash2 className="h-4 w-4" /> <span className="hidden sm:inline">{removeMode ? 'Cancel Remove' : 'Remove Device'}</span><span className="sm:hidden">{removeMode ? 'Cancel' : 'Remove'}</span>
              </button>
            )}
            <Link 
              to="/devices/add" 
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm py-2 sm:py-2.5 px-3 sm:px-5 rounded-2xl flex items-center gap-1.5 sm:gap-2 transition-colors"
            >
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Add Device</span><span className="sm:hidden">Add</span>
            </Link>
          </div>
        </div>

        {/* ---------------------------------------------------- */}
        {/* VIEW 1: TRADITIONAL LIST VIEW                        */}
        {/* ---------------------------------------------------- */}
        {viewMode === 'list' && (
          <>
            <div className="overflow-x-auto -mx-4 sm:mx-0">
              <table className="w-full text-left min-w-[480px]">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300 text-xs sm:text-sm">
                    {removeMode && (
                      <th className="px-3 sm:px-6 py-3 sm:py-4 font-semibold w-10 sm:w-12">
                        <input
                          type="checkbox"
                          checked={devices.length > 0 && selectedIds.length === devices.length}
                          onChange={toggleSelectAll}
                          className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-indigo-600"
                          aria-label="Select all devices"
                        />
                      </th>
                    )}
                    <th className="px-3 sm:px-6 py-3 sm:py-4 font-semibold">Device Name</th>
                    <th className="px-3 sm:px-6 py-3 sm:py-4 font-semibold">Wattage</th>
                    <th className="px-3 sm:px-6 py-3 sm:py-4 font-semibold">Count</th>
                    <th className="px-3 sm:px-6 py-3 sm:py-4 font-semibold hidden sm:table-cell">Daily Usage (h)</th>
                    <th className="px-3 sm:px-6 py-3 sm:py-4 font-semibold w-10 sm:w-16"></th>
                  </tr>
                </thead>
                <tbody>
                  {devices.length === 0 ? (
                    <tr>
                      <td colSpan={removeMode ? 6 : 5} className="px-3 sm:px-6 py-10 text-center text-slate-500 dark:text-slate-400">
                        No devices added yet. Click 'Add Device' to start tracking.
                      </td>
                    </tr>
                  ) : (
                    devices.map((device, idx) => (
                      <tr 
                        key={device.id} 
                        className={`cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${idx !== devices.length - 1 ? 'border-b border-slate-50 dark:border-slate-800' : ''}`}
                        onClick={() => setSelectedDevice(device)}
                      >
                        {removeMode && (
                          <td className="px-3 sm:px-6 py-3 sm:py-4" onClick={(event) => event.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(device.id)}
                              onChange={() => toggleSelectOne(device.id)}
                              className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-indigo-600"
                              aria-label={`Select ${device.name}`}
                            />
                          </td>
                        )}
                        <td className="px-3 sm:px-6 py-3 sm:py-4 text-slate-800 dark:text-slate-100 font-medium">
                          <div className="flex items-center gap-2">
                            {getIconForDevice(device.name, device.type)}
                            <span>{device.name}</span>
                          </div>
                        </td>
                        <td className="px-3 sm:px-6 py-3 sm:py-4 text-slate-600 dark:text-slate-300">{device.wattage} W</td>
                        <td className="px-3 sm:px-6 py-3 sm:py-4 text-slate-600 dark:text-slate-300">{device.count}</td>
                        <td className="px-3 sm:px-6 py-3 sm:py-4 text-slate-600 dark:text-slate-300 hidden sm:table-cell">{device.dailyUsageHours}</td>
                        <td 
                          className="px-3 sm:px-6 py-3 sm:py-4 text-slate-400 dark:text-slate-500 hover:text-indigo-650 dark:hover:text-indigo-400 transition-colors"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDevice(device);
                            setIsEditing(true);
                          }}
                        >
                          <Edit2 className="h-4 w-4" />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {removeMode && (
              <div className="flex items-center justify-between mt-4">
                <p className="text-sm text-slate-500 dark:text-slate-400">{selectedIds.length} chosen</p>
                <button
                  onClick={() => setShowRemoveConfirm(true)}
                  className="text-white bg-red-550 hover:bg-red-650 font-semibold text-sm py-2 px-4 rounded-xl flex items-center gap-2 cursor-pointer"
                  disabled={selectedIds.length === 0}
                >
                  <Trash2 className="h-4 w-4" /> Delete
                </button>
              </div>
            )}
          </>
        )}

        {/* ---------------------------------------------------- */}
        {/* VIEW 2: INTERACTIVE HOUSE MODEL VIEW                 */}
        {/* ---------------------------------------------------- */}
        {viewMode === 'house' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Sidebar Columns: Catalog and Unassigned */}
            <div className="lg:col-span-4 space-y-6">
              
              {/* Placement Instruction Banner */}
              {activeSelection && (
                <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-250 dark:border-indigo-850 p-4 rounded-2xl flex items-center justify-between shadow-xs animate-pulse">
                  <div className="flex items-center gap-2.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-indigo-650 dark:bg-indigo-455"></div>
                    <p className="text-xs text-indigo-900 dark:text-indigo-350 font-medium">
                      Select room to place <span className="font-bold">{activeSelection.type === 'template' ? activeSelection.template.name : devices.find(d => d.id === activeSelection.deviceId)?.name}</span>
                    </p>
                  </div>
                  <button 
                    onClick={() => setActiveSelection(null)}
                    className="text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 font-bold"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {/* Unassigned Devices Section */}
              <div className="bg-slate-50 dark:bg-slate-950/20 border-2 border-slate-200 dark:border-slate-800 p-5 rounded-[2rem] space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-slate-550 dark:text-slate-400" />
                    <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Unassigned Devices</h3>
                  </div>
                  <span className="bg-slate-200 dark:bg-slate-800 text-[10px] px-2 py-0.5 rounded-full font-bold text-slate-650 dark:text-slate-400">
                    {unassignedDevices.length}
                  </span>
                </div>
                
                {unassignedDevices.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-450 py-5 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900/30">
                    All devices placed in rooms.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 max-h-[160px] overflow-y-auto pr-1 history-scroll">
                    {unassignedDevices.map((dev) => {
                      const isSelected = activeSelection?.type === 'device' && activeSelection.deviceId === dev.id;
                      return (
                        <div
                          key={dev.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'device', deviceId: dev.id }));
                            setDraggedItem({ type: 'device', deviceId: dev.id });
                          }}
                          onDragEnd={() => setDraggedItem(null)}
                          onClick={() => {
                            if (activeSelection?.type === 'device' && activeSelection.deviceId === dev.id) {
                              setActiveSelection(null);
                            } else {
                              setActiveSelection({ type: 'device', deviceId: dev.id });
                            }
                          }}
                          className={`flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-500 hover:shadow-xs transition-all cursor-grab active:cursor-grabbing select-none ${isSelected ? 'border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/50 dark:bg-indigo-950/20' : ''}`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {getIconForDevice(dev.name, dev.type)}
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate leading-tight">{dev.name}</p>
                              <p className="text-[10px] text-slate-400 dark:text-slate-500">
                                {dev.wattage}W × {dev.count}
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 animate-pulse" />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              
              {/* Room Wattage Summary Section */}
              <div className="bg-slate-50 dark:bg-slate-950/20 border-2 border-slate-200 dark:border-slate-800 p-5 rounded-[2rem] space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-indigo-650 dark:text-indigo-400" />
                    <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Load Summary</h3>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                    Wattage
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1 history-scroll">
                  {(() => {
                    const roomSummaryList: { id: string; name: string; floorName: string; wattage: number }[] = [];
                    houseStructure.floors.forEach(floor => {
                      floor.rooms.forEach(room => {
                        const roomDevices = devices.filter(d => houseStructure.deviceToRoomMap[d.id] === room.id);
                        const wattage = roomDevices.reduce((sum, d) => sum + (d.wattage * d.count), 0);
                        roomSummaryList.push({
                          id: room.id,
                          name: room.name,
                          floorName: floor.name,
                          wattage
                        });
                      });
                    });

                    if (roomSummaryList.length === 0) {
                      return (
                        <p className="text-xs text-slate-500 dark:text-slate-450 py-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900/30">
                          No rooms configured yet.
                        </p>
                      );
                    }

                    // Sort by wattage descending
                    roomSummaryList.sort((a, b) => b.wattage - a.wattage);
                    const grandTotal = roomSummaryList.reduce((sum, r) => sum + r.wattage, 0);

                    return (
                      <div className="space-y-2.5">
                        {roomSummaryList.map(r => {
                          const percentage = grandTotal > 0 ? (r.wattage / grandTotal) * 100 : 0;
                          return (
                            <div key={r.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 space-y-2 shadow-xs">
                              <div className="flex items-center justify-between text-xs">
                                <div className="min-w-0 pr-2">
                                  <span className="font-bold text-slate-800 dark:text-slate-100 truncate block leading-tight">{r.name}</span>
                                  <span className="text-[9px] text-slate-400 dark:text-slate-500">{r.floorName}</span>
                                </div>
                                <span className="font-bold text-indigo-650 dark:text-indigo-400 shrink-0">{r.wattage} W</span>
                              </div>
                              {grandTotal > 0 && (
                                <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-850 rounded-full overflow-hidden">
                                  <div 
                                    className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all duration-500" 
                                    style={{ width: `${percentage}%` }}
                                  ></div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                        {grandTotal > 0 && (
                          <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                            <span>Building Total</span>
                            <span className="text-indigo-650 dark:text-indigo-400">{grandTotal} W</span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Device Catalog Section */}
              <div className="bg-slate-50 dark:bg-slate-950/20 border-2 border-slate-200 dark:border-slate-800 p-5 rounded-[2rem] space-y-4 flex flex-col min-h-[340px]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <LayoutGrid className="w-4 h-4 text-indigo-650 dark:text-indigo-400" />
                    <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Device Catalog</h3>
                  </div>
                  {catalogStep !== 'categories' && (
                    <button
                      onClick={() => {
                        if (catalogStep === 'models') setCatalogStep('brands');
                        else if (catalogStep === 'brands') setCatalogStep('categories');
                      }}
                      className="text-[10px] font-extrabold text-indigo-650 hover:text-indigo-805 dark:text-indigo-400 cursor-pointer uppercase tracking-wider bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg"
                    >
                      ← Back
                    </button>
                  )}
                </div>

                <div className="flex-1">
                  {/* STEP 1: CATEGORIES */}
                  {catalogStep === 'categories' && (
                    <div className="space-y-3">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                        Select category to browse, or select/drag scanning and custom tools.
                      </p>

                      {/* Vision Scanner Option */}
                      {scanningState.loading ? (
                        <div className="border-2 border-indigo-200 dark:border-indigo-800/50 bg-indigo-50/20 dark:bg-indigo-950/10 rounded-xl p-3.5 flex items-center gap-3 animate-pulse">
                          <div className="w-4 h-4 border-2 border-indigo-650 border-t-transparent rounded-full animate-spin"></div>
                          <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">{scanningState.status}</p>
                        </div>
                      ) : (
                        <div className="relative border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-3 flex items-center justify-between hover:border-indigo-500 transition-all select-none">
                          <div className="flex items-center gap-3">
                            <Camera className="w-5 h-5 text-indigo-650" />
                            <div className="text-left">
                              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">Scan Device</p>
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">Identify using Vision AI photo</p>
                            </div>
                          </div>
                          <label className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-[10px] px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors select-none">
                            Scan
                            <input
                              type="file"
                              accept="image/*"
                              capture="environment"
                              onChange={handleSidebarScan}
                              className="hidden"
                              disabled={scanningState.loading}
                            />
                          </label>
                        </div>
                      )}
                      
                      {/* Draggable Custom Option */}
                      <div
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'custom' }));
                          setDraggedItem({ type: 'custom' });
                        }}
                        onDragEnd={() => setDraggedItem(null)}
                        onClick={() => {
                          setActiveSelection({
                            type: 'template',
                            template: {
                              name: '',
                              category: 'Custom',
                              wattage: 100,
                              dailyUsageHours: 4,
                              iconName: 'HelpCircle'
                            }
                          });
                        }}
                        className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-500 hover:shadow-xs transition-all cursor-grab active:cursor-grabbing select-none"
                      >
                        <Plus className="w-4 h-4 text-indigo-650" />
                        <div className="text-left">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-100">Custom Device</p>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">Drag to add manually from scratch</p>
                        </div>
                      </div>

                      <div className="h-[1px] bg-slate-150 dark:bg-slate-850 my-2"></div>

                      <div className="grid grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-1 history-scroll">
                        {Object.keys(deviceTypesDB).map((category) => (
                          <button
                            key={category}
                            onClick={() => {
                              setCatalogCategory(category);
                              setCatalogStep('brands');
                            }}
                            className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-500 hover:shadow-xs transition-all text-left cursor-pointer"
                          >
                            {getDeviceIcon(getIconNameForCategory(category))}
                            <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate">{category}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* STEP 2: BRANDS */}
                  {catalogStep === 'brands' && (
                    <div className="space-y-3">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Category: <span className="text-indigo-655 dark:text-indigo-400 font-extrabold">{catalogCategory}</span>
                      </p>
                      <div className="grid grid-cols-2 gap-2 max-h-[250px] overflow-y-auto pr-1 history-scroll">
                        {Object.keys(deviceTypesDB[catalogCategory] || {}).map((brand) => (
                          <button
                            key={brand}
                            onClick={() => {
                              setCatalogBrand(brand);
                              setCatalogStep('models');
                            }}
                            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-500 hover:shadow-xs transition-all text-center font-bold text-xs text-slate-800 dark:text-slate-100 cursor-pointer truncate"
                          >
                            {brand}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* STEP 3: MODELS */}
                  {catalogStep === 'models' && (
                    <div className="space-y-3">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider space-y-0.5">
                        <p>Category: <span className="text-slate-600 dark:text-slate-300 font-bold">{catalogCategory}</span></p>
                        <p>Brand: <span className="text-indigo-655 dark:text-indigo-400 font-extrabold">{catalogBrand}</span></p>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                        Drag a model card into a room, or click it to select.
                      </p>
                      
                      <div className="grid grid-cols-1 gap-2 max-h-[200px] overflow-y-auto pr-1 history-scroll">
                        {(deviceTypesDB[catalogCategory]?.[catalogBrand] || []).map((model) => {
                          const isSelected = activeSelection?.type === 'template' && activeSelection.template.name === model.name;
                          return (
                            <div
                              key={model.name}
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData('text/plain', JSON.stringify({
                                  type: 'dbModel',
                                  category: catalogCategory,
                                  brand: catalogBrand,
                                  modelName: model.name,
                                  wattage: model.wattage
                                }));
                                setDraggedItem({ type: 'dbModel' });
                              }}
                              onDragEnd={() => setDraggedItem(null)}
                              onClick={() => {
                                setActiveSelection({
                                  type: 'template',
                                  template: {
                                    name: model.name,
                                    category: catalogCategory,
                                    wattage: model.wattage,
                                    dailyUsageHours: getDefaultUsageHours(catalogCategory),
                                    iconName: getIconNameForCategory(catalogCategory)
                                  }
                                });
                              }}
                              className={`flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-500 hover:shadow-xs transition-all cursor-grab active:cursor-grabbing select-none ${isSelected ? 'border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/50 dark:bg-indigo-950/20' : ''}`}
                            >
                              <div className="min-w-0 pr-2">
                                <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate leading-tight">{model.name}</p>
                                <p className="text-[9px] text-slate-400 dark:text-slate-500 mt-0.5">Estimated: {model.wattage}W</p>
                              </div>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 animate-pulse shrink-0" />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* House Interactive Canvas */}
            <div className="lg:col-span-8 bg-slate-50/40 dark:bg-slate-950/10 p-4 sm:p-6 rounded-[2.5rem] flex flex-col items-center">
              
              {/* Building Name Header */}
              <div className="mb-4 flex items-center justify-center gap-2 group/bname min-h-[38px]">
                {editingBuildingName ? (
                  <form onSubmit={(e) => { e.preventDefault(); handleSaveBuildingName(); }} className="flex items-center gap-1">
                    <input
                      type="text"
                      value={tempBuildingName}
                      onChange={(e) => setTempBuildingName(e.target.value)}
                      className="px-3 py-1 border border-slate-355 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl text-sm font-bold text-center text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                      autoFocus
                    />
                    <button type="submit" className="p-1 text-emerald-600 hover:text-emerald-700 cursor-pointer"><Check className="w-4 h-4" /></button>
                    <button type="button" onClick={() => setEditingBuildingName(false)} className="p-1 text-red-500 cursor-pointer"><X className="w-4 h-4" /></button>
                  </form>
                ) : (
                  <h3 
                    onClick={() => { setTempBuildingName(houseStructure.name || 'House Model'); setEditingBuildingName(true); }}
                    className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2 cursor-pointer hover:text-indigo-650 transition-colors"
                    title="Click to rename building"
                  >
                    {houseStructure.name || 'House Model'}
                    <Edit2 className="w-3 h-3 text-slate-400 opacity-60 group-hover/bname:opacity-100 transition-opacity" />
                  </h3>
                )}
              </div>

              {/* Roof attic */}
              <div className="w-full max-w-[550px] mb-4 z-10 flex justify-center">
                <svg 
                  viewBox="0 0 550 80" 
                  className="w-full h-[80px] drop-shadow-md select-none"
                >
                  <defs>
                    <linearGradient id="roofGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#3b82f6" />
                      <stop offset="60%" stopColor="#4f46e5" />
                      <stop offset="100%" stopColor="#1d4ed8" />
                    </linearGradient>
                    
                    {/* Solar Panel pattern overlay */}
                    <pattern id="solarPattern" width="20" height="20" patternUnits="userSpaceOnUse">
                      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                    </pattern>
                  </defs>

                  {/* Main triangle with rounded corners using stroke trick */}
                  <path 
                    d="M 15 72 L 275 8 L 535 72 Z" 
                    fill="url(#roofGrad)" 
                    stroke="url(#roofGrad)" 
                    strokeWidth="12" 
                    strokeLinejoin="round" 
                  />

                  {/* Solar panel pattern overlay inside the triangle */}
                  <path 
                    d="M 15 72 L 275 8 L 535 72 Z" 
                    fill="url(#solarPattern)" 
                    stroke="transparent" 
                    strokeWidth="12" 
                    strokeLinejoin="round"
                    className="pointer-events-none"
                  />

                  {/* Glowing bottom ridge */}
                  <path
                    d="M 12 73 L 538 73"
                    stroke="#60a5fa"
                    strokeWidth="3"
                    strokeLinecap="round"
                    opacity="0.8"
                  />
                </svg>
              </div>

              {/* Walls / Floors Container */}
              <div className="w-full max-w-[490px] bg-white dark:bg-slate-900 border-x-2 border-b-2 border-slate-200 dark:border-slate-800 rounded-b-[2rem] shadow-lg flex flex-col p-4 sm:p-6 gap-6 relative">
                
                {houseStructure.floors.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 dark:text-slate-550 text-sm font-medium border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                    No floors added yet. Click "+ Add Floor" below to construct your house layout.
                  </div>
                ) : (
                  houseStructure.floors.map((floor, floorIdx) => {
                    return (
                      <div key={floor.id} className="space-y-3 relative group/floor">
                        
                        {/* Floor header details */}
                        <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-850">
                          <div className="flex items-center gap-2">
                            {editingFloorId === floor.id ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  value={editingFloorName}
                                  onChange={(e) => setEditingFloorName(e.target.value)}
                                  className="px-2 py-0.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none"
                                  autoFocus
                                />
                                <button onClick={() => handleRenameFloor(floor.id)} className="p-1 text-emerald-600 hover:text-emerald-700"><Check className="w-3.5 h-3.5" /></button>
                                <button onClick={() => setEditingFloorId(null)} className="p-1 text-red-500"><X className="w-3.5 h-3.5" /></button>
                              </div>
                            ) : (
                              <h4 
                                onDoubleClick={() => { setEditingFloorId(floor.id); setEditingFloorName(floor.name); }}
                                className="text-xs font-bold uppercase tracking-wider text-slate-455 dark:text-slate-500 flex items-center gap-1.5 cursor-pointer hover:text-slate-700"
                              >
                                {floor.name}
                                <Edit2 className="w-3 h-3 text-slate-350 dark:text-slate-650 opacity-0 group-hover/floor:opacity-100 transition-opacity" />
                              </h4>
                            )}
                          </div>

                          {/* Floor controls */}
                          <div className="flex items-center gap-1 opacity-0 group-hover/floor:opacity-100 transition-opacity">
                            <button
                              onClick={() => moveFloor(floorIdx, 'up')}
                              disabled={floorIdx === 0}
                              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 disabled:opacity-30"
                              title="Move Floor Up"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => moveFloor(floorIdx, 'down')}
                              disabled={floorIdx === houseStructure.floors.length - 1}
                              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 disabled:opacity-30"
                              title="Move Floor Down"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteFloor(floor.id)}
                              className="p-1 text-slate-450 hover:text-red-500 transition-colors"
                              title="Delete Floor"
                            >
                              <Trash className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Rooms grid list inside floor */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                          {floor.rooms.map((room) => {
                            // Find devices in this room
                            const roomDevices = devices.filter(d => houseStructure.deviceToRoomMap[d.id] === room.id);
                            const totalWattage = roomDevices.reduce((sum, d) => sum + (d.wattage * d.count), 0);
                            const isDragOver = dragOverRoomId === room.id;
                            const isTargetable = activeSelection !== null;
                            
                            return (
                              <div
                                key={room.id}
                                onDragOver={(e) => { e.preventDefault(); setDragOverRoomId(room.id); }}
                                onDragLeave={() => setDragOverRoomId(null)}
                                onDrop={(e) => handleDropOnRoom(e, room.id, room.name)}
                                onClick={() => handleRoomClickToPlace(room.id, room.name)}
                                className={`p-3.5 rounded-2xl border min-h-[120px] flex flex-col justify-between transition-all duration-200 relative group/room ${
                                  isDragOver 
                                    ? 'border-indigo-500 bg-indigo-500/5 shadow-xs scale-[1.01]' 
                                    : isTargetable
                                      ? 'border-indigo-400/40 border-dashed bg-indigo-550/5 animate-pulse cursor-pointer hover:border-indigo-650'
                                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20'
                                }`}
                              >
                                {/* Room header labels */}
                                <div className="flex items-center justify-between mb-2">
                                  {editingRoomId === room.id ? (
                                    <div className="flex items-center gap-1 w-full">
                                      <input
                                        type="text"
                                        value={editingRoomName}
                                        onChange={(e) => setEditingRoomName(e.target.value)}
                                        className="px-1.5 py-0.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none w-2/3"
                                        autoFocus
                                      />
                                      <button onClick={() => handleRenameRoom(room.id)} className="p-0.5 text-emerald-600 hover:text-emerald-700"><Check className="w-3 h-3" /></button>
                                      <button onClick={() => setEditingRoomId(null)} className="p-0.5 text-red-500"><X className="w-3 h-3" /></button>
                                    </div>
                                  ) : (
                                    <span 
                                      onDoubleClick={() => { setEditingRoomId(room.id); setEditingRoomName(room.name); }}
                                      className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 cursor-pointer hover:text-indigo-605 transition-colors"
                                    >
                                      <span>{room.name}</span>
                                      {totalWattage > 0 && (
                                        <span className="text-[9px] font-extrabold bg-slate-100 dark:bg-slate-800 text-indigo-650 dark:text-indigo-400 px-1.5 py-0.5 rounded-md shrink-0">
                                          {totalWattage} W
                                        </span>
                                      )}
                                      <Edit2 className="w-2.5 h-2.5 text-slate-400 opacity-0 group-hover/room:opacity-100 transition-opacity" />
                                    </span>
                                  )}

                                  {/* Delete room icon */}
                                  <button
                                    onClick={(e) => { e.stopPropagation(); handleDeleteRoom(room.id); }}
                                    className="opacity-0 group-hover/room:opacity-100 p-0.5 text-slate-400 hover:text-red-550 transition-all"
                                    title="Delete Room"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                {/* Room devices list */}
                                <div className="space-y-1.5 flex-1 mb-3">
                                  {roomDevices.length === 0 ? (
                                    <div className="h-full flex items-center justify-center py-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                                      <span className="text-[10px] text-slate-400 dark:text-slate-550 text-center px-2">
                                        {isTargetable ? 'Click to place here' : 'Drag devices here'}
                                      </span>
                                    </div>
                                  ) : (
                                    <div className="grid grid-cols-1 gap-1">
                                      {roomDevices.map((dev) => (
                                        <div
                                          key={dev.id}
                                          draggable
                                          onDragStart={(e) => {
                                            e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'move', deviceId: dev.id, sourceRoomId: room.id }));
                                            setDraggedItem({ type: 'move', deviceId: dev.id, sourceRoomId: room.id });
                                          }}
                                          onDragEnd={() => setDraggedItem(null)}
                                          onClick={(e) => { e.stopPropagation(); setSelectedDevice(dev); }}
                                          title={`${dev.name}${dev.brand || dev.type ? `\nModel: ${[dev.brand, dev.type].filter(Boolean).join(' ')}` : ''}\nWattage: ${dev.wattage} W\nCount: ${dev.count}\nDaily Hours: ${dev.dailyUsageHours}h\nDaily Cost: Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(dev.wattage * dev.count * dev.dailyUsageHours * rate / 1000)}`}
                                          className="group/item flex items-center justify-between p-1.5 rounded-lg border border-slate-200/60 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-500 transition-colors cursor-pointer select-none"
                                        >
                                          <div className="flex items-center gap-1.5 min-w-0">
                                            {getIconForDevice(dev.name, dev.type)}
                                            <span className="text-[10px] font-bold text-slate-800 dark:text-slate-100 truncate max-w-[80px]" title={dev.type || dev.name}>
                                              {dev.type || dev.name}
                                            </span>
                                            {dev.count > 1 && (
                                              <span className="text-[8px] bg-slate-100 dark:bg-slate-800 px-1 rounded-sm font-bold text-slate-500">
                                                {dev.count}x
                                              </span>
                                            )}
                                          </div>
                                          <button
                                            onClick={(e) => { e.stopPropagation(); handleUnassignDevice(dev.id); }}
                                            className="opacity-0 group-hover/item:opacity-100 text-slate-400 hover:text-red-500 p-0.5"
                                            title="Unassign Device"
                                          >
                                            <X className="w-3 h-3" />
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                {/* Room inner bottom Quick-Add buttons */}
                                <button
                                  onClick={(e) => { e.stopPropagation(); setRoomForQuickAddSelector({ id: room.id, name: room.name }); }}
                                  className="w-full py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 hover:border-indigo-500 rounded-lg flex items-center justify-center gap-1 text-[10px] font-bold text-slate-500 hover:text-indigo-650 transition-colors cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" /> Add Device
                                </button>
                              </div>
                            );
                          })}

                          {/* Inline Room Adding form */}
                          {addingRoomToFloorId === floor.id ? (
                            <form 
                              onSubmit={(e) => { e.preventDefault(); handleAddRoom(floor.id); }} 
                              className="border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-col justify-center items-center gap-2 bg-slate-50/20 dark:bg-slate-900/10 min-h-[120px]"
                            >
                              <input
                                type="text"
                                placeholder="Room (e.g. Kitchen)"
                                value={newRoomName}
                                onChange={(e) => setNewRoomName(e.target.value)}
                                className="w-full px-3 py-1.5 border border-slate-350 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                                autoFocus
                                required
                              />
                              <div className="flex gap-1.5 w-full">
                                <button type="submit" className="flex-1 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold">
                                  Add
                                </button>
                                <button type="button" onClick={() => setAddingRoomToFloorId(null)} className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-lg text-xs">
                                  Cancel
                                </button>
                              </div>
                            </form>
                          ) : (
                            <button
                              onClick={() => { setAddingRoomToFloorId(floor.id); setNewRoomName(''); }}
                              className="border border-dashed border-slate-200 dark:border-slate-800 hover:border-indigo-500 hover:text-indigo-650 transition-colors rounded-2xl flex flex-col items-center justify-center py-4 min-h-[120px] text-slate-500 dark:text-slate-450 cursor-pointer"
                            >
                              <Plus className="w-4 h-4 mb-1" />
                              <span className="text-[10px] font-bold uppercase tracking-wider">Add Room</span>
                            </button>
                          )}
                        </div>

                      </div>
                    );
                  })
                )}

              </div>

              {/* Add Floor controls */}
              <div className="w-full max-w-[550px] mt-4 z-10">
                {isAddingFloor ? (
                  <form 
                    onSubmit={handleAddFloor} 
                    className="w-full bg-white dark:bg-slate-900 border-2 border-dashed border-slate-200 dark:border-slate-850 p-4 rounded-[1.5rem] flex items-center gap-3"
                  >
                    <input
                      type="text"
                      placeholder="Floor Name (e.g. attic, basement)"
                      value={newFloorName}
                      onChange={(e) => setNewFloorName(e.target.value)}
                      className="flex-1 px-3 py-2 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                      autoFocus
                      required
                    />
                    <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-xl text-xs cursor-pointer">
                      Save
                    </button>
                    <button type="button" onClick={() => setIsAddingFloor(false)} className="bg-slate-150 dark:bg-slate-800 text-slate-500 py-2 px-4 rounded-xl text-xs cursor-pointer">
                      Cancel
                    </button>
                  </form>
                ) : (
                  <button
                    onClick={() => { setIsAddingFloor(true); setNewFloorName(`Floor ${houseStructure.floors.length + 1}`); }}
                    className="w-full border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-indigo-500 hover:text-indigo-650 hover:bg-white dark:hover:bg-slate-900/50 transition-all rounded-[1.5rem] py-3.5 flex items-center justify-center gap-2 text-slate-500 dark:text-slate-450 font-bold text-xs uppercase tracking-wider cursor-pointer"
                  >
                    <Plus className="h-4 w-4" /> Add Floor
                  </button>
                )}
              </div>

            </div>

          </div>
        )}

      </div>

      {/* Remove Confirmation dialog modal */}
      {showRemoveConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl w-full max-w-sm overflow-hidden animate-fade-in">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Remove devices?</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                {selectedIds.length} device will be deleted. This action cannot be undone.
              </p>
            </div>
            <div className="p-6 flex items-center gap-3 justify-end bg-slate-50 dark:bg-slate-950">
              <button
                onClick={() => setShowRemoveConfirm(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-650 dark:text-slate-300 text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  await removeDevices(selectedIds);
                  setShowRemoveConfirm(false);
                }}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Add Form modal */}
      {quickAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-fade-in">
          <form onSubmit={handleSaveQuickAdd} className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900 sticky top-0 z-10">
              <div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Configure Device</h3>
                <p className="text-xs text-slate-550 dark:text-slate-450 mt-1 font-medium">Adding to {quickAdd.roomName}</p>
              </div>
              <button 
                type="button"
                onClick={() => setQuickAdd(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-250"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">Device Name*</label>
                <input
                  required
                  type="text"
                  value={quickAddName}
                  onChange={(e) => setQuickAddName(e.target.value)}
                  placeholder="e.g. Smart TV"
                  className="w-full px-4 py-2.5 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:border-indigo-650 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">Brand Name</label>
                  <input
                    type="text"
                    value={quickAddBrand}
                    onChange={(e) => setQuickAddBrand(e.target.value)}
                    placeholder="e.g. Coocaa"
                    className="w-full px-4 py-2.5 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:border-indigo-650 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">Model/Type</label>
                  <input
                    type="text"
                    value={quickAddType}
                    onChange={(e) => setQuickAddType(e.target.value)}
                    placeholder="e.g. 43-inch"
                    className="w-full px-4 py-2.5 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:border-indigo-650 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">Wattage (W)*</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={quickAddWattage}
                    onChange={(e) => setQuickAddWattage(e.target.value)}
                    placeholder="100"
                    className="w-full px-4 py-2.5 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:border-indigo-650 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">Count*</label>
                  <input
                    required
                    type="number"
                    min="1"
                    max="100"
                    value={quickAddCount}
                    onChange={(e) => setQuickAddCount(e.target.value)}
                    placeholder="1"
                    className="w-full px-4 py-2.5 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:border-indigo-650 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">Hours/Day*</label>
                  <input
                    required
                    type="number"
                    min="0"
                    max="24"
                    step="0.5"
                    value={quickAddUsage}
                    onChange={(e) => setQuickAddUsage(e.target.value)}
                    placeholder="4"
                    className="w-full px-4 py-2.5 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:border-indigo-650 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setQuickAdd(null)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingQuickAdd}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl disabled:opacity-70 transition-colors text-sm"
              >
                {savingQuickAdd ? 'Adding...' : 'Add Device'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Room Quick Add Selector (Mobile Fallback Modal) */}
      {roomForQuickAddSelector && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900 sticky top-0 z-10">
              <div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Add to {roomForQuickAddSelector.name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-405 mt-1 font-medium">Select a template or add custom</p>
              </div>
              <button 
                onClick={() => setRoomForQuickAddSelector(null)}
                className="text-slate-400 hover:text-slate-655 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-4">
              <button
                onClick={() => {
                  const customTemplate: DeviceTemplate = {
                    name: '',
                    category: 'Custom',
                    wattage: 100,
                    dailyUsageHours: 4,
                    iconName: 'HelpCircle'
                  };
                  openQuickAdd(customTemplate, roomForQuickAddSelector.id, roomForQuickAddSelector.name);
                  setRoomForQuickAddSelector(null);
                }}
                className="w-full border-2 border-dashed border-slate-200 dark:border-slate-805 hover:border-indigo-500 hover:bg-slate-50 dark:hover:bg-slate-950 rounded-2xl p-4 flex items-center justify-center gap-2 text-sm font-semibold text-slate-650 dark:text-slate-300 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Custom Device
              </button>

              <div className="h-[2px] bg-slate-100 dark:bg-slate-850"></div>

              <div className="grid grid-cols-2 gap-2">
                {Object.keys(deviceTypesDB).map((category) => (
                  <button
                    key={category}
                    onClick={() => {
                      const categoryDefaultTemplate: DeviceTemplate = {
                        name: category,
                        category: category,
                        wattage: category === 'TV' ? 100 : category === 'AC' ? 800 : category === 'Laptop' ? 65 : category === 'Kulkas' ? 120 : category === 'Mesin Cuci' ? 400 : 100,
                        dailyUsageHours: getDefaultUsageHours(category),
                        iconName: getIconNameForCategory(category)
                      };
                      openQuickAdd(categoryDefaultTemplate, roomForQuickAddSelector.id, roomForQuickAddSelector.name);
                      setRoomForQuickAddSelector(null);
                    }}
                    className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-500 hover:bg-slate-55 dark:hover:bg-slate-950 transition-all text-left cursor-pointer"
                  >
                    <span className="text-slate-550">
                      {getDeviceIcon(getIconNameForCategory(category))}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate leading-tight">{category}</p>
                      <p className="text-[10px] text-slate-450 dark:text-slate-500 mt-0.5">Add {category}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Device Details and Edit Modal */}
      {selectedDevice && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">
                  {isEditing ? 'Edit Device Details' : 'Device Details'}
                </h3>
                {!isEditing && houseStructure.deviceToRoomMap[selectedDevice.id] && (
                  <p className="text-xs text-indigo-650 dark:text-indigo-400 font-bold mt-1.5">
                    Located in: {
                      (() => {
                        let foundRoomName = 'Unknown Room';
                        const roomId = houseStructure.deviceToRoomMap[selectedDevice.id];
                        houseStructure.floors.forEach(f => {
                          const r = f.rooms.find(rm => rm.id === roomId);
                          if (r) foundRoomName = `${f.name} - ${r.name}`;
                        });
                        return foundRoomName;
                      })()
                    }
                  </p>
                )}
              </div>
              <button 
                onClick={() => { setSelectedDevice(null); setIsEditing(false); }}
                className="text-slate-455 hover:text-slate-655 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            {isEditing ? (
              <form onSubmit={async (e) => {
                e.preventDefault();
                if (!user) return;
                try {
                  const devRef = doc(db, 'users', user.uid, 'devices', selectedDevice.id);
                  await updateDoc(devRef, {
                    name: editName.trim(),
                    brand: editBrand.trim() || '',
                    type: editType.trim() || '',
                    wattage: Number(editWattage),
                    count: Number(editCount),
                    dailyUsageHours: Number(editDailyHours),
                  });
                  setSelectedDevice({
                    ...selectedDevice,
                    name: editName.trim(),
                    brand: editBrand.trim() || '',
                    type: editType.trim() || '',
                    wattage: Number(editWattage),
                    count: Number(editCount),
                    dailyUsageHours: Number(editDailyHours),
                  });
                  setIsEditing(false);
                } catch (err) {
                  handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/devices`);
                }
              }} className="flex-1 overflow-y-auto flex flex-col">
                <div className="p-6 space-y-4 flex-1">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">Device Name*</label>
                    <input
                      required
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-4 py-2.5 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:border-indigo-650 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">Brand Name</label>
                    <input
                      type="text"
                      value={editBrand}
                      onChange={(e) => setEditBrand(e.target.value)}
                      className="w-full px-4 py-2.5 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:border-indigo-650 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">Brand Type/Model</label>
                    <input
                      type="text"
                      value={editType}
                      onChange={(e) => setEditType(e.target.value)}
                      className="w-full px-4 py-2.5 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:border-indigo-650 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">Wattage (W)*</label>
                      <input
                        required
                        type="number"
                        min="0"
                        value={editWattage}
                        onChange={(e) => setEditWattage(e.target.value)}
                        className="w-full px-4 py-2.5 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:border-indigo-650 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">Count*</label>
                      <input
                        required
                        type="number"
                        min="1"
                        max="100"
                        value={editCount}
                        onChange={(e) => setEditCount(e.target.value)}
                        className="w-full px-4 py-2.5 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:border-indigo-650 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">Hours/Day*</label>
                      <input
                        required
                        type="number"
                        min="0"
                        max="24"
                        step="0.5"
                        value={editDailyHours}
                        onChange={(e) => setEditDailyHours(e.target.value)}
                        className="w-full px-4 py-2.5 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:border-indigo-650 text-sm"
                      />
                    </div>
                  </div>
                </div>
                <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex gap-3 justify-end sticky bottom-0 z-10">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-650 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-colors text-sm cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="p-6 space-y-4 overflow-y-auto flex-1">
                  <div>
                    <label className="text-xs font-bold text-slate-400 dark:text-slate-550 uppercase tracking-wide">Device Name</label>
                    <div className="font-semibold text-slate-800 dark:text-slate-100 text-lg mt-0.5">{selectedDevice.name}</div>
                  </div>
                  {selectedDevice.brand && (
                    <div>
                      <label className="text-xs font-bold text-slate-400 dark:text-slate-550 uppercase tracking-wide">Brand Name</label>
                      <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{selectedDevice.brand}</div>
                    </div>
                  )}
                  {selectedDevice.type && (
                    <div>
                      <label className="text-xs font-bold text-slate-400 dark:text-slate-550 uppercase tracking-wide">Brand Type/Model</label>
                      <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{selectedDevice.type}</div>
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-4 border-t border-slate-100 dark:border-slate-800 pt-4">
                    <div>
                      <label className="text-xs font-bold text-slate-400 dark:text-slate-550 uppercase tracking-wide">Wattage</label>
                      <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{selectedDevice.wattage} W</div>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-400 dark:text-slate-550 uppercase tracking-wide">Count</label>
                      <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{selectedDevice.count}</div>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-400 dark:text-slate-550 uppercase tracking-wide">Daily Usage</label>
                      <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{selectedDevice.dailyUsageHours} hrs</div>
                    </div>
                  </div>
                </div>
                <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex gap-3 sticky bottom-0 z-10">
                  <button 
                    onClick={() => setIsEditing(true)}
                    className="flex-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-750 dark:text-slate-200 font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-1.5 text-sm cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" /> Edit
                  </button>
                  <button 
                    onClick={() => {
                      setSelectedIds([selectedDevice.id]);
                      setShowRemoveConfirm(true);
                    }}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-1.5 text-sm cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" /> Remove
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
