// Current queue version for detect modification
var control_queue_version = 0;

// Current song progression is second. 
var current_song_duration = "";
var current_song_elapsed = "";

// Current time (in second) since last status management
var time_between_status_management = 0;

// Current player state 
var current_player_state = "";

/************************************
 * 
 *  Event manager at page loading.
 * 
 ************************************/
function controlOnLoad() {
    controlManageStatus();
    window.setInterval(controlOnEachSecond, 1000);
}

function controlOnEachSecond() {
    time_between_status_management = time_between_status_management +1;
    if (time_between_status_management>=3) {
        controlManageStatus();
    }
    else {
        if (current_player_state == "play")
            controlShowSongTime(time_between_status_management);
    }
}

function controlBtnPreviousOnClick() {
    const params = new URLSearchParams();

    params.append("action", "previous");
    fetch(utilsApiRoot() + `/player?${params}`, {method: 'POST', headers: { 'Accept': 'application/json' }})
        .then(response => {
            if (!response.ok) {
                throw new Error('When going to previous item : Network response was not ok ' + response.statusText);
            }
            return response.json()
        })
        .then(data => {
            if (data.success) {
                controlManageStatus();
            }
        });
}

function controlBtnPlayPauseOnClick() {
    const params = new URLSearchParams();

    params.append("action", "toggle-play-pause");
    fetch(utilsApiRoot() + `/player?${params}`, {method: 'POST', headers: { 'Accept': 'application/json' }})
        .then(response => {
            if (!response.ok) {
                throw new Error('When toggling play/pause : Network response was not ok ' + response.statusText);
            }
            return response.json()
        })
        .then(data => {
            if (data.success) {
                controlManageStatus();
            }
        })
}

function controlBtnNextOnClick() {
    const params = new URLSearchParams();

    params.append("action", "next");
    fetch(utilsApiRoot() + `/player?${params}`, {method: 'POST', headers: { 'Accept': 'application/json' }})
        .then(response => {
            if (!response.ok) {
                throw new Error('When going to next item : Network response was not ok ' + response.statusText);
            }
            return response.json()
        })
        .then(data => {
            if (data.success) {
                controlManageStatus();
            }
        });
}

function controlBtnSettingsOnClick() {
    settingsActivateDropDown();
}

function controlManageStatus() {
    fetch(utilsApiRoot() + "/player/status", {
        method: 'GET', headers: { 'Accept': 'application/json' }
    })
        .then(response => {
            if (!response.ok) {
                throw new Error('When getting player status : Network response was not ok ' + response.statusText);
            }

            return response.json()
        })
        .then(data => {
            if (data.success) {
                if (data.success == "OK" && data.payload) {
                    if (data.payload) {
                        settingsTestRefreshDb(data.payload);
                        controlShowStatus(data.payload);
                    }
                    else {
                        throw new Error('Status not in returned payload.');
                    };
                };
                time_between_status_management = 0;
            };
        });
}

function controlShowStatus(parStatusJson) {

    // Save current state
    if (parStatusJson.state)
        current_player_state = parStatusJson.state;

    // Update play/pause icon
    if (parStatusJson.state) {
        varBtnPlayPauseSong = document.querySelector("#control-play-pause > button");
        if (parStatusJson.state == "play") {
            varBtnPlayPauseSong.classList.remove("control-play-btn");
            varBtnPlayPauseSong.classList.add("control-pause-btn");
        }
        else {
            varBtnPlayPauseSong.classList.remove("control-pause-btn");
            varBtnPlayPauseSong.classList.add("control-play-btn");
        }
    }

    // If queue has changed, refresh his display.
    if (control_queue_version != parStatusJson.queue_version) {
        control_queue_version = parStatusJson.queue_version;
        queueRefresh();
    }

    // Show current item
    var_current_item_id = parStatusJson.current_song_id;
    var_display_title = "";
    var_display_complement = "";
    if ("current_song_item" in parStatusJson) {
        var_mr_stream_name = "";
        var_title = "";
        var_artist = "";

        // Get current item attributes
        if("mr_stream_name" in parStatusJson.current_song_item)
            var_mr_stream_name = parStatusJson.current_song_item.mr_stream_name;
        if("title" in parStatusJson.current_song_item)
            var_title = parStatusJson.current_song_item.title;
        if("artist" in parStatusJson.current_song_item)
            var_artist = parStatusJson.current_song_item.artist;

        // Calculate display title and display complement
        if (var_mr_stream_name.length > 0) {
            var_display_title = var_mr_stream_name;
            var_display_complement = var_title;
        }
        else {
            var_display_title = var_title;
            var_display_complement = var_artist;
        }
    }

    // Show display title and display complement
    document.getElementById("current-item-title").innerText = var_display_title;
    document.getElementById("current-item-complement").innerText = var_display_complement;
    document.getElementById("current-item-id").value = var_current_item_id

    // Set control volume position
    if("volume" in parStatusJson) {
        varIntVolume = Number(parStatusJson.volume);
        if(!isNaN(varIntVolume))
            volumeSetPosition(varIntVolume);
    }

    // Set progression 
    current_song_duration = parStatusJson.duration;
    current_song_elapsed = parStatusJson.elapsed;
    controlShowSongTime();

    // Check the current item in queue
    queueCheckCurrentItem();
}

function controlShowSongTime(par_add_int_elapsed = 0) {
    if ((!isNaN(current_song_duration) && !isNaN(current_song_elapsed)) && current_song_duration!="" && current_song_elapsed!="") {
        int_current_song_duration = parseInt(current_song_duration);
        int_current_song_elapsed = parseInt(current_song_elapsed) + par_add_int_elapsed;
        if (int_current_song_elapsed>int_current_song_duration)
            int_current_song_elapsed = int_current_song_duration;

        document.getElementById("song-progression").style.width = ((int_current_song_elapsed * 100) / int_current_song_duration).toString() + "%";

        str_current_song_duration = (Math.trunc(int_current_song_duration/60)).toString().padStart(2, '0') + ":" + (int_current_song_duration%60).toString().padStart(2, '0');
        document.getElementById("song-duration").innerText = str_current_song_duration;

        str_current_song_elapsed = (Math.trunc(int_current_song_elapsed/60)).toString().padStart(2, '0') + ":" + (int_current_song_elapsed%60).toString().padStart(2, '0');
        document.getElementById("song-elapsed").innerText = str_current_song_elapsed;
    }
    else {
        document.getElementById("song-duration").innerText = "00:00";
        document.getElementById("song-elapsed").innerText = "00:00";
        document.getElementById("song-progression").style.width = "0%";
    }
}



