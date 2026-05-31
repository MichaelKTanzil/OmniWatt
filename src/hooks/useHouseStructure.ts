import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

export interface RoomLayout {
  id: string;
  name: string;
}

export interface FloorLayout {
  id: string;
  name: string;
  rooms: RoomLayout[];
}

export interface HouseStructure {
  name?: string;
  floors: FloorLayout[];
  deviceToRoomMap: Record<string, string>; // deviceId -> roomId
}

export function useHouseStructure() {
  const { user } = useAuth();
  const [houseStructure, setHouseStructure] = useState<HouseStructure>({ name: 'House Model', floors: [], deviceToRoomMap: {} });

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

  const saveHouseStructure = (newStructure: HouseStructure) => {
    setHouseStructure(newStructure);
    if (user) {
      localStorage.setItem(`omniwatt_house_structure_${user.uid}`, JSON.stringify(newStructure));
    }
  };

  return { houseStructure, setHouseStructure, saveHouseStructure };
}
