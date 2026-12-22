import { Image } from "expo-image";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { initials } from "@/lib/format";
import { hairline, useThemeColors } from "@/lib/theme";

/** A provider's photo, or their initials on the brand tint when they have not added one. */
export function ProviderAvatar({ name, url, size }: { name: string; url: string | null; size: number }) {
  const c = useThemeColors();
  const frame = { width: size, height: size, borderRadius: size / 2, borderWidth: hairline, borderColor: c.border };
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
  return (
    <View style={frame} className="items-center justify-center bg-primary/10" accessible={false}>
      <Text className="font-semibold text-primary" style={{ fontSize: Math.round(size * 0.36) }}>
        {initials(name)}
      </Text>
    </View>
  );
}
