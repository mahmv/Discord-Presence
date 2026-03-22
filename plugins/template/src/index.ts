import { logger } from "@vendetta";
import { findByStoreName, findByProps } from "@vendetta/metro";
import { storage } from "@vendetta/plugin";
import Settings from "./Settings";

let updateInterval: NodeJS.Timeout;
const APPLICATION_ID = "616940877042155531";
let browsingTimestamp = Date.now();
let lastChannelId: string | null = null;

export default {
    // This tells Kettu to show the little Gear icon next to your plugin
    settings: Settings,

    onLoad: () => {
        logger.info("DiscordPresence: Booting up RPC engine!");
        browsingTimestamp = Date.now();

        updateInterval = setInterval(() => {
            try {
                // Fetch settings from our new menu
                const optPrivacy = storage.privacy ?? false;
                const optBrowse = storage.browse ?? true;
                const optCall = storage.call ?? true;

                const SelectedChannelStore = findByStoreName("SelectedChannelStore");
                const ChannelStore = findByStoreName("ChannelStore");
                const GuildStore = findByStoreName("GuildStore");
                const UserStore = findByStoreName("UserStore");
                const FluxDispatcher = findByProps("dispatch", "isDispatching");

                if (!SelectedChannelStore || !ChannelStore || !FluxDispatcher) return;

                const channelId = SelectedChannelStore.getChannelId();
                
                if (channelId !== lastChannelId) {
                    browsingTimestamp = Date.now(); 
                    lastChannelId = channelId;
                }

                const channel = ChannelStore.getChannel(channelId);
                const guild = GuildStore?.getGuild(channel?.guild_id);

                let detailsStr = "";
                let stateStr = "";

                // Normal Browsing Check (Assuming voice state check is added later if needed)
                if (optBrowse) {
                    if (optPrivacy) {
                        detailsStr = "Browsing through";
                        stateStr = "Privacy Mode Enabled";
                    } else if (channel?.guild_id && guild) {
                        detailsStr = "Reading in channel:";
                        stateStr = `#${channel.name} (Server: ${guild.name})`;
                    } else if (channel?.type === 1) {
                        const recipient = UserStore?.getUser(channel.recipients[0]);
                        detailsStr = "Reading DMs from:";
                        stateStr = `@${recipient?.username || "a friend"}`;
                    } else if (channel?.type === 3) {
                        detailsStr = "Reading in group DM:";
                        stateStr = channel.name || "Unnamed Group";
                    } else {
                        detailsStr = "Navigating UI";
                        stateStr = "Browsing menus...";
                    }
                } else {
                    // If browsing is turned off, we don't send anything
                    return;
                }

                FluxDispatcher.dispatch({
                    type: "LOCAL_ACTIVITY_UPDATE",
                    socketId: "KettuPresence",
                    pid: 1337,
                    activity: {
                        application_id: APPLICATION_ID,
                        name: "Discord",
                        type: 3, 
                        details: detailsStr,
                        state: stateStr,
                        timestamps: { start: browsingTimestamp },
                        assets: {
                            large_text: "Discord"
                        }
                    }
                });
                
            } catch (e) {
                logger.error(`[DiscordPresence] Error: ${e}`);
            }
        }, 5000);
    },

    onUnload: () => {
        clearInterval(updateInterval);
        
        try {
            const FluxDispatcher = findByProps("dispatch", "isDispatching");
            if (FluxDispatcher) {
                FluxDispatcher.dispatch({
                    type: "LOCAL_ACTIVITY_UPDATE",
                    socketId: "KettuPresence",
                    pid: 1337,
                    activity: null
                });
            }
        } catch(e) {}
        
        logger.info("DiscordPresence: Plugin stopped.");
    }
}