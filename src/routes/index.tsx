import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import heroImg from "@/assets/hero-pro.jpg";
import providerImg from "@/assets/provider-pro.jpg";
import {
  Search, Shield, Star, Wrench, Sparkles, Truck, Hammer, Paintbrush, Trees,
  Zap as ZapIcon, Refrigerator, Ruler, Wind, ArrowRight, CheckCircle2,
  GraduationCap, Baby, Dog, HeartHandshake, PartyPopper, Camera, Laptop, Bike,
  Home, MonitorSmartphone, Music, Briefcase, Package, Languages, Dumbbell,
  ClipboardList, ShoppingBag, Car, Megaphone, PenTool, Globe, Users, Headset,
  Calculator, BookOpen, FlaskConical, Atom, Leaf, Palette, Video, Wallet, Tag,
  MapPin, BadgeCheck, CalendarCheck, MessageSquare, Gift, Lock, Ticket,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BlueLink — Book trusted service professionals in the UAE" },
      { name: "description", content: "Discover, compare and book verified plumbers, electricians, cleaners, tutors and more near you with BlueLink." },
      { property: "og:title", content: "BlueLink — Book trusted service professionals" },
      { property: "og:description", content: "Verified providers, protected payments and honest reviews from real bookings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  Wrench, Zap: ZapIcon, Sparkles, Truck, Hammer, Paintbrush, Trees, Refrigerator, Ruler, Wind,
  GraduationCap, Baby, Dog, HeartHandshake, PartyPopper, Camera, Laptop, Bike, Home,
  MonitorSmartphone, Music, Briefcase, Package, Languages, Dumbbell, ClipboardList,
  ShoppingBag, Car, Megaphone, PenTool, Globe, Users, Headset, Calculator, BookOpen,
  FlaskConical, Atom, Leaf, Palette, Video, Wallet,
};

const SLUG_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  babysitting: Baby, childcare: Baby, "pet-sitting": Dog, "dog-walking": Dog,
  "event-assistance": PartyPopper, "event-staffing": Users, "fitness-coaching": Dumbbell,
  "tech-support-general": MonitorSmartphone, "computer-setup": Laptop, "device-setup": MonitorSmartphone,
  "cleaning-service": Sparkles, "elderly-assistance": HeartHandshake, "personal-assistance": HeartHandshake,
  "house-sitting": Home, "shopping-assistance": ShoppingBag, "driving-assistance": Car,
  "moving-assistance": Truck, delivery: Package, "delivery-errands": Bike,
  translation: Languages, photography: Camera, videography: Video, "music-lessons": Music,
  "art-lessons": Palette, "graphic-design": PenTool, "web-design": Globe,
  "marketing-assistance": Megaphone, "social-media": Megaphone, "content-creation": PenTool,
  "sales-assistance": Wallet, "customer-service": Headset, "data-entry": ClipboardList,
  "admin-assistance": ClipboardList, "virtual-assistance": Laptop, "freelance-professional": Briefcase,
  "academic-tutoring": GraduationCap, "maths-tutoring": Calculator, "physics-tutoring": Atom,
  "chemistry-tutoring": FlaskConical, "biology-tutoring": Leaf, "english-tutoring": BookOpen,
  "arabic-tutoring": Languages, "languages-tutoring": Languages, "cs-tutoring": Laptop,
  "business-tutoring": Briefcase, "accounting-tutoring": Calculator, "economics-tutoring": Wallet,
  "exam-prep": BookOpen, "homework-help": BookOpen, "research-assistance": Search,
};

export function categoryIcon(icon?: string | null, slug?: string | null) {
  return (icon ? ICON[icon] : undefined) ?? (slug ? SLUG_ICON[slug] : undefined) ?? Tag;
}

