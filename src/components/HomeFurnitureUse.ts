import {createContext} from 'react';
import type {HomeFurnitureSession} from '../core/homeFurnitureActivities';
export const HomeFurnitureUse=createContext<HomeFurnitureSession|undefined>(undefined);
