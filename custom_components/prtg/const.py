DOMAIN = "prtg"
SCAN_SECONDS = 60
COLUMNS = "objid,probe,group,device,sensor,status,status_raw,lastvalue,message_raw,tags"

# PRTG status_raw -> fixed state in Home Assistant
STATUS = {
    1: "unknown", 2: "unknown", 3: "up", 4: "warning", 5: "down", 6: "unknown",
    7: "paused", 8: "paused", 9: "paused", 10: "unusual", 11: "paused",
    12: "paused", 13: "down_ack", 14: "down_partial",
}
STATES = ["up", "warning", "unusual", "down", "down_partial", "down_ack", "paused", "unknown"]
