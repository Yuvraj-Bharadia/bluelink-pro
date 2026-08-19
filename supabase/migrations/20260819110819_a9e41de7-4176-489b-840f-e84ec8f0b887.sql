update public.categories c set icon = m.icon from (values
('babysitting','Baby'),('childcare','Baby'),('pet-sitting','Dog'),('dog-walking','Dog'),
('event-assistance','PartyPopper'),('event-staffing','Users'),('fitness-coaching','Dumbbell'),
('tech-support-general','MonitorSmartphone'),('computer-setup','Laptop'),('device-setup','MonitorSmartphone'),
('cleaning-service','Sparkles'),('elderly-assistance','HeartHandshake'),('personal-assistance','HeartHandshake'),
('house-sitting','Home'),('shopping-assistance','ShoppingBag'),('driving-assistance','Car'),
('moving-assistance','Truck'),('delivery','Package'),('translation','Languages'),('photography','Camera'),
('videography','Video'),('music-lessons','Music'),('art-lessons','Palette'),('graphic-design','PenTool'),
('web-design','Globe'),('marketing-assistance','Megaphone'),('social-media','Megaphone'),
('content-creation','PenTool'),('sales-assistance','Wallet'),('customer-service','Headset'),
('data-entry','ClipboardList'),('admin-assistance','ClipboardList'),('virtual-assistance','Laptop'),
('freelance-professional','Briefcase'),('maths-tutoring','Calculator'),('physics-tutoring','Atom'),
('chemistry-tutoring','FlaskConical'),('biology-tutoring','Leaf'),('english-tutoring','BookOpen'),
('arabic-tutoring','Languages'),('languages-tutoring','Languages'),('cs-tutoring','Laptop'),
('business-tutoring','Briefcase'),('accounting-tutoring','Calculator'),('economics-tutoring','Wallet'),
('exam-prep','BookOpen'),('homework-help','BookOpen'),('research-assistance','Search')
) as m(slug, icon) where c.slug = m.slug and c.icon is null;