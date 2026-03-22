import { storage } from "@vendetta/plugin";
import { useProxy } from "@vendetta/storage";
import { Forms } from "@vendetta/ui/components";

const { FormSwitchRow } = Forms;

export default () => {
    // This makes the UI instantly react when you flip a switch
    useProxy(storage);

    return (
        <>
            <FormSwitchRow
                label="Privacy Mode"
                subLabel="Hides specific channel and server names."
                // Read from storage, but fallback to 'false' if it doesn't exist yet
                value={storage.privacy ?? false}
                onValueChange={(val: boolean) => (storage.privacy = val)}
            />
            <FormSwitchRow
                label="Show Browsing Status"
                subLabel="Show what channel or DM you are reading."
                // Read from storage, fallback to 'true'
                value={storage.browse ?? true}
                onValueChange={(val: boolean) => (storage.browse = val)}
            />
            <FormSwitchRow
                label="Show Calling Status"
                subLabel="Show when you are in a Voice Channel."
                // Read from storage, fallback to 'true'
                value={storage.call ?? true}
                onValueChange={(val: boolean) => (storage.call = val)}
            />
        </>
    );
};