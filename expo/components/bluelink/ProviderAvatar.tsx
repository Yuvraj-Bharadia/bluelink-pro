import { Image } from "expo-image";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { initials } from "@/lib/format";

// Someone without a photo gets their initials on a colour, always the same one for the same name, as on the website.
const TINTS = ["bg-mango", "bg-mint", "bg-rose", "bg-sky"];

/** A provider's photo in the logo's rounded-link shape, or their initials on one of the brand colours. */
export function ProviderAvatar({ name, url, size }: { name: string; url: string | null; size: number }) {
  const frame = { width: size, height: size, borderRadius: Math.round(size * 0.32) };
  if (url) {
    return (
      <Image
        source={{ uri: url }}
        style={frame}
        contentFit="cover"
        transition={200}
        accessibilityLabel={`Photo of ${name}`}
      />
    );
  }
  const tint = TINTS[[...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % TINTS.length];
  return (
    <View style={frame} className={`items-center justify-center ${tint}`} accessible={false}>
      <Text className="font-display font-semibold text-foreground" style={{ fontSize: Math.round(size * 0.38) }}>
        {initials(name)}
      </Text>
    </View>
  );
}
