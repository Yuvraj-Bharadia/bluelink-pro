import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";

/** A failed or unavailable load: what went wrong in plain words, and a way to try again. */
export function LoadProblem({ title, detail, onRetry }: { title: string; detail?: string; onRetry?: () => void }) {
  return (
    <View className="items-center gap-stack px-margin py-pause">
      <Text variant="subtitle" className="text-center">
        {title}
      </Text>
      {detail ? <Text className="text-center text-[15px] text-muted-foreground">{detail}</Text> : null}
      {onRetry ? (
        <Button className="mt-item min-w-[140px]" onPress={onRetry}>
          Try again
        </Button>
      ) : null}
    </View>
  );
}
