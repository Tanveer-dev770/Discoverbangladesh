import {
  createIcons,
  MapPin, Heart, Search, Menu, X, ChevronRight, ChevronLeft, ChevronDown,
  ArrowRight, ArrowLeft, ArrowUp, Share2, Clock, Calendar, Wallet, Ticket, Eye,
  Star, User, Users, LogIn, LogOut, Home, Compass, Landmark, Mountain, Waves,
  TreePine, Droplets, Sailboat, Droplet, Leaf, Church, Library, PawPrint, Tent,
  Palette, Flower2, Building2, Image as ImageIcon, Settings, LayoutDashboard,
  Edit, Trash2, Plus, Check, CheckCircle2, AlertTriangle, AlertCircle, Info,
  Loader2, Camera, Upload, RefreshCw, Filter, Languages, Bus, Train, Plane,
  Ship, Car, Hotel, Utensils, Lightbulb, ShieldCheck, Accessibility, Copy,
  Mail, Phone, Facebook, Instagram, Twitter, Youtube, BookOpen, Sparkles, Sun,
  Map as MapIcon, Pencil, FileText, Database, KeyRound, Tag, BedDouble,
  Navigation, Send, MessageSquare, TrendingUp, Ban, Quote, Columns3, Link2,
  Globe, List, Grid, SlidersHorizontal, CalendarDays, Clock3, WalletCards,
  CircleUser, GripVertical, PenLine, EyeOff, BadgeCheck, ExternalLink,
  Bookmark, HeartOff, CircleOff, SearchX, FolderOpen, Star as StarIcon,
  CloudUpload, Inbox, Lock, MessageCircle, MapPinned, Shield, Tags,
  PlusCircle, FileEdit, Grid2X2, Shield as ShieldIcon, Share, Megaphone,
} from 'lucide';

export const iconSet = {
  MapPin, Heart, Search, Menu, X, ChevronRight, ChevronLeft, ChevronDown,
  ArrowRight, ArrowLeft, ArrowUp, Share2, Clock, Calendar, Wallet, Ticket, Eye,
  Star, User, Users, LogIn, LogOut, Home, Compass, Landmark, Mountain, Waves,
  TreePine, Droplets, Sailboat, Droplet, Leaf, Church, Library, PawPrint, Tent,
  Palette, Flower2, Building2, Image: ImageIcon, Settings, LayoutDashboard,
  Edit, Trash2, Plus, Check, CheckCircle2, AlertTriangle, AlertCircle, Info,
  Loader2, Camera, Upload, RefreshCw, Filter, Languages, Bus, Train, Plane,
  Ship, Car, Hotel, Utensils, Lightbulb, ShieldCheck, Accessibility, Copy,
  Mail, Phone, Facebook, Instagram, Twitter, Youtube, BookOpen, Sparkles, Sun,
  Map: MapIcon, Pencil, FileText, Database, KeyRound, Tag, BedDouble,
  Navigation, Send, MessageSquare, TrendingUp, Ban, Quote, Columns3, Link2,
  Globe, List, Grid, SlidersHorizontal, CalendarDays, Clock3, WalletCards,
  CircleUser, GripVertical, PenLine, EyeOff, BadgeCheck, ExternalLink,
  Bookmark, HeartOff, CircleOff, SearchX, FolderOpen,
  CloudUpload, Inbox, Lock, MessageCircle, MapPinned, Shield, Tags,
  PlusCircle, FileEdit, Grid2X2,
};

export function refreshIcons() {
  createIcons({ icons: iconSet, attrs: { 'aria-hidden': 'true' } });
}

const ICON_ALIASES = {
  waves: 'Waves', mountain: 'Mountain', 'tree-pine': 'TreePine', droplets: 'Droplets',
  sailboat: 'Sailboat', pawprint: 'PawPrint', 'paw-print': 'PawPrint', tent: 'Tent',
  leaf: 'Leaf', palette: 'Palette', 'flower-2': 'Flower2', landmark: 'Landmark',
  'building-2': 'Building2', church: 'Church', library: 'Library', droplet: 'Droplet',
  tag: 'Tag', map: 'Map', image: 'Image', users: 'Users', user: 'User',
};

// Converts stored (possibly kebab/lowercase) icon names into a registered
// lucide PascalCase name so cards/admin always render an SVG.
export function normalizeIcon(name) {
  if (!name) return 'Tag';
  const lower = String(name).toLowerCase();
  if (ICON_ALIASES[lower]) return ICON_ALIASES[lower];
  if (/^[A-Z]/.test(name)) return name; // already PascalCase
  return lower
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
}

export function icon(name, size = 20) {
  return `<i data-lucide="${normalizeIcon(name)}" style="width:${size}px;height:${size}px"></i>`;
}