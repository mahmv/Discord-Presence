import { logger } from "@vendetta";
import { findByStoreName, findByProps } from "@vendetta/metro";

let updateInterval: NodeJS.Timeout;
const APPLICATION_ID = "616940877042155531";
let browsingTimestamp = Date.now();
let lastChannelId: string | null = null;

export default {
    onLoad: () => {
        logger.info("DiscordPresence: Booting up RPC engine!");
        browsingTimestamp = Date.now();

        // Set the interval to update presence every 5 seconds
        updateInterval = setInterval(() => {
            try {
                // Safely grab stores and the Dispatcher
                const SelectedChannelStore = findByStoreName("SelectedChannelStore");
                const ChannelStore = findByStoreName("ChannelStore");
                const GuildStore = findByStoreName("GuildStore");
                const UserStore = findByStoreName("UserStore");
                const FluxDispatcher = findByProps("dispatch", "isDispatching");

                if (!SelectedChannelStore || !ChannelStore || !FluxDispatcher) return;

                const channelId = SelectedChannelStore.getChannelId();
                
                // Reset timestamp if you jump to a new channel
                if (channelId !== lastChannelId) {
                    browsingTimestamp = Date.now(); 
                    lastChannelId = channelId;
                }

                const channel = ChannelStore.getChannel(channelId);
                const guild = GuildStore?.getGuild(channel?.guild_id);

                let detailsStr = "Navigating UI";
                let stateStr = "Browsing menus...";

                if (channel?.guild_id && guild) {
                    detailsStr = "Reading in channel:";
                    stateStr = `#${channel.name} (Server: ${guild.name})`;
                } else if (channel?.type === 1) {
                    const recipient = UserStore?.getUser(channel.recipients[0]);
                    detailsStr = "Reading DMs from:";
                    stateStr = `@${recipient?.username || "a friend"}`;
                } else if (channel?.type === 3) {
                    detailsStr = "Reading in group DM:";
                    stateStr = channel.name || "Unnamed Group";
                }

                // Push the Rich Presence payload to your profile
                FluxDispatcher.dispatch({
                    type: "LOCAL_ACTIVITY_UPDATE",
                    socketId: "KettuPresence",
                    pid: 1337,
                    activity: {
                        application_id: APPLICATION_ID,
                        name: "Discord",
                        type: 3, // Type 3 is "Watching"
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
        
        // Wipe the presence from your profile when you turn the plugin off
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